import "server-only";

import { allianceMembers, seasons, wars, type Alliance, type Season } from "@mcoc/db/schema";
import {
  loadPeriods,
  nextWarAt,
  periodAt,
  periodOrder,
  warAt,
  warSlots,
} from "@mcoc/game-data/calendar";
import { and, count, desc, eq, isNull } from "drizzle-orm";

import { startAllianceSeason } from "@/features/defense/start-season";
import { createWar } from "@/features/war/create";
import { db } from "@/lib/db";

import { applyEndTime, getEndEarly, usualAttackEnd } from "./end-time";
import { warNumber, type CalendarWar } from "./numbering";

async function getOpenSeason(allianceId: number): Promise<Season | undefined> {
  const [season] = await db()
    .select()
    .from(seasons)
    .where(and(eq(seasons.allianceId, allianceId), isNull(seasons.closedAt)))
    .limit(1);
  return season;
}

/** Brings the alliance's open season to the one the calendar says is on. */
async function followPeriod(allianceId: number, now: Date) {
  const period = periodAt(await loadPeriods(db()), now);
  if (!period) return undefined;
  const open = await getOpenSeason(allianceId);
  const shared = {
    startsOn: period.startsOn,
    endsOn: period.endsOn,
    plannedWars: warSlots(period).length,
    attackersPerMember: period.attackersPerMember,
  };
  if (open && periodOrder(open) === periodOrder(period)) {
    const changed = (Object.keys(shared) as (keyof typeof shared)[]).some(
      (key) => open[key] !== shared[key],
    );
    if (changed) await db().update(seasons).set(shared).where(eq(seasons.id, open.id));
    return { period, season: { ...open, ...shared } };
  }
  // A season ahead of the calendar was typed by hand: it is left alone.
  if (open && periodOrder(open) > periodOrder(period)) return undefined;
  const [existing] = await db()
    .select({ id: seasons.id })
    .from(seasons)
    .where(
      and(
        eq(seasons.allianceId, allianceId),
        eq(seasons.number, period.number),
        eq(seasons.kind, period.kind),
      ),
    )
    .limit(1);
  if (existing) return undefined;
  await startAllianceSeason(allianceId, { number: period.number, kind: period.kind, ...shared });
  const season = await getOpenSeason(allianceId);
  return season && { period, season };
}

/** Opens the war the calendar says is on, once, for an alliance that takes part in it. */
export async function openCurrentWar(alliance: Alliance, now: Date): Promise<void> {
  const current = await followPeriod(alliance.id, now);
  if (!current) return;
  const { period, season } = current;
  const early = await getEndEarly(alliance.id);
  await applyEndTime(alliance.id, early);
  if (!(period.kind === "season" ? alliance.playsSeason : alliance.playsOffSeason)) return;
  const slot = warAt(period, now);
  if (!slot || (season.autoWarAt && season.autoWarAt >= slot.opensAt)) return;
  const [members] = await db()
    .select({ total: count() })
    .from(allianceMembers)
    .where(and(eq(allianceMembers.allianceId, alliance.id), isNull(allianceMembers.disabledAt)));
  if (!members?.total) return;
  const [last] = await db()
    .select()
    .from(wars)
    .where(eq(wars.seasonId, season.id))
    .orderBy(desc(wars.number))
    .limit(1);
  // Somebody may have opened it by hand already.
  if (!last || last.createdAt < slot.opensAt) {
    await createWar(season.id, {
      number: warNumber(last?.number, slot.number),
      tier: last?.tier ?? season.currentTier,
      matchmakingAt: slot.opensAt,
      attackEndsAt: usualAttackEnd(slot.opensAt, early),
    });
  }
  await db().update(seasons).set({ autoWarAt: slot.opensAt }).where(eq(seasons.id, season.id));
}

/**
 * Seasons and wars open on the schedule of the game (see `openDueWars`) and, in case that run is
 * late, when somebody enters the app. A page still opens when this fails.
 */
export async function ensureCalendar(alliance: Alliance): Promise<void> {
  try {
    await openCurrentWar(alliance, new Date());
  } catch (error) {
    console.error("War calendar not applied", error);
  }
}

/** The calendar's war on now and the one after it, when the season is the one the calendar follows. */
export async function getCalendarWars(season: {
  number: number;
  kind: Season["kind"];
}): Promise<{ followed: boolean; current?: CalendarWar; next?: CalendarWar }> {
  const now = new Date();
  const period = periodAt(await loadPeriods(db()), now);
  if (!period || periodOrder(period) !== periodOrder(season)) return { followed: false };
  const current = warAt(period, now);
  const next = nextWarAt(period, now);
  return { followed: true, ...(current && { current }), ...(next && { next }) };
}
