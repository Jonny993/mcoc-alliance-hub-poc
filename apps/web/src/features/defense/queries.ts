import "server-only";

import {
  allianceMembers,
  champions,
  rosterEntries,
  seasonDefenders,
  gameGlobals,
  gamePeriods,
  seasons,
  type Season,
} from "@mcoc/db/schema";
import { getWarNodes, type WarNodeAbility, type WarTier } from "@mcoc/game-data/war";
import { and, asc, count, desc, eq, inArray, isNotNull, sql } from "drizzle-orm";
import { cookies } from "next/headers";

import { BATTLEGROUP_COOKIE, pickBattlegroup } from "@/features/alliance/default-battlegroup";
import { getAlliance } from "@/features/alliance/queries";
import { getAccess } from "@/features/auth/access";
import { ensureCalendar } from "@/features/calendar/sync";
import { mayPlan } from "@/features/auth/access-rules";
import { getGroupChange, getDefenderSpots, getSeasonGroups } from "@/features/war/players";
import { inGroups, movedWithoutDefense } from "@/features/war/rules";
import { championPortraitUrl } from "@/lib/assets";
import { db } from "@/lib/db";

import type { DefenderView, DefenseMember, GlobalView, SeasonView } from "./types";

export function toSeasonView(season: Season): SeasonView {
  return {
    id: season.id,
    number: season.number,
    kind: season.kind,
    startsOn: season.startsOn,
    endsOn: season.endsOn,
    plannedWars: season.plannedWars,
    attackersPerMember: season.attackersPerMember,
    currentTier: season.currentTier,
    closed: season.closedAt !== null,
  };
}

/** Seasons of an alliance, newest first. */
export async function getSeasons(allianceId: number): Promise<SeasonView[]> {
  const rows = await db()
    .select()
    .from(seasons)
    .where(eq(seasons.allianceId, allianceId))
    .orderBy(desc(seasons.id));
  return rows.map(toSeasonView);
}

export interface SeasonGlobals {
  attack?: GlobalView;
  defense?: GlobalView;
}

/** Where a season of an alliance finds what every alliance shares. */
export const samePeriod = and(
  eq(gamePeriods.number, seasons.number),
  eq(gamePeriods.kind, seasons.kind),
);

export async function getPeriodGlobals(periodId: number): Promise<SeasonGlobals> {
  const rows = await db().select().from(gameGlobals).where(eq(gameGlobals.periodId, periodId));
  const result: SeasonGlobals = {};
  for (const row of rows) {
    result[row.side] = {
      name: row.name,
      tag: row.tag,
      championIds: row.championIds,
      lines: row.lines,
    };
  }
  return result;
}

/** The place of a season in the game calendar. */
export async function getSeasonPeriod(seasonId: number) {
  const [row] = await db()
    .select({ id: gamePeriods.id, startsOn: gamePeriods.startsOn })
    .from(seasons)
    .innerJoin(gamePeriods, samePeriod)
    .where(eq(seasons.id, seasonId))
    .limit(1);
  return row;
}

export async function getSeasonGlobals(seasonId: number): Promise<SeasonGlobals> {
  const period = await getSeasonPeriod(seasonId);
  return period ? getPeriodGlobals(period.id) : {};
}

/** Defenders of a season, all three battlegroups. */
export async function getSeasonDefenders(seasonId: number): Promise<DefenderView[]> {
  const rows = await db()
    .select({
      battlegroup: seasonDefenders.battlegroup,
      node: seasonDefenders.node,
      memberId: seasonDefenders.memberId,
      memberName: allianceMembers.inGameName,
      telegramName: allianceMembers.telegramName,
      championId: champions.id,
      slug: champions.slug,
      name: champions.name,
      championClass: champions.championClass,
      imageUrl: champions.imageUrl,
      tags: champions.tags,
      stars: seasonDefenders.stars,
      rank: rosterEntries.rank,
      signature: rosterEntries.signature,
      ascension: rosterEntries.ascension,
    })
    .from(seasonDefenders)
    .innerJoin(allianceMembers, eq(allianceMembers.id, seasonDefenders.memberId))
    .innerJoin(champions, eq(champions.id, seasonDefenders.championId))
    .leftJoin(
      rosterEntries,
      and(
        eq(rosterEntries.memberId, seasonDefenders.memberId),
        eq(rosterEntries.championId, seasonDefenders.championId),
        eq(rosterEntries.stars, seasonDefenders.stars),
      ),
    )
    .where(eq(seasonDefenders.seasonId, seasonId))
    .orderBy(asc(seasonDefenders.node));
  return rows.map(({ slug, ...row }) => ({ ...row, portraitUrl: championPortraitUrl(slug) }));
}

/** The members of one battlegroup with their rosters, ready for the picker. */
export async function getDefenseMembers(
  members: readonly {
    id: number;
    inGameName: string;
    telegramName: string | null;
    battlegroup: number;
  }[],
): Promise<DefenseMember[]> {
  if (members.length === 0) return [];
  // Rosters are for planning: a plain member gets only their own, never the others'.
  const access = await getAccess();
  const readableIds = members
    .filter((member) => mayPlan(access?.role) || member.id === access?.memberId)
    .map((member) => member.id);
  const rows = await db()
    .select({
      memberId: rosterEntries.memberId,
      championId: champions.id,
      slug: champions.slug,
      name: champions.name,
      championClass: champions.championClass,
      imageUrl: champions.imageUrl,
      tags: champions.tags,
      stars: rosterEntries.stars,
      rank: rosterEntries.rank,
      signature: rosterEntries.signature,
      ascension: rosterEntries.ascension,
    })
    .from(rosterEntries)
    .innerJoin(champions, eq(champions.id, rosterEntries.championId))
    .where(inArray(rosterEntries.memberId, readableIds));
  return members.map((member) => ({
    id: member.id,
    name: member.inGameName,
    telegramName: member.telegramName,
    battlegroup: member.battlegroup,
    roster: rows
      .filter((row) => row.memberId === member.id)
      .map(({ memberId: _memberId, slug, ...row }) => ({
        ...row,
        portraitUrl: championPortraitUrl(slug),
      })),
  }));
}

/**
 * Those among `ids` who were removed from the alliance, to keep showing what they already had in a
 * war or a past season. Their rosters are not sent: they can be given nothing new.
 */
export async function getDisabledPlayers(ids: readonly number[]): Promise<DefenseMember[]> {
  if (ids.length === 0) return [];
  const rows = await db()
    .select({
      id: allianceMembers.id,
      name: allianceMembers.inGameName,
      telegramName: allianceMembers.telegramName,
      battlegroup: allianceMembers.battlegroup,
    })
    .from(allianceMembers)
    .where(and(inArray(allianceMembers.id, [...ids]), isNotNull(allianceMembers.disabledAt)))
    .orderBy(sql`lower(${allianceMembers.inGameName})`);
  return rows.map((row) => ({ ...row, disabled: true, roster: [] }));
}

/** Every champion with what a search result shows, to pick the ones a global applies to. */
export async function getChampionCatalog() {
  const rows = await db()
    .select({
      id: champions.id,
      name: champions.name,
      slug: champions.slug,
      championClass: champions.championClass,
      imageUrl: champions.imageUrl,
    })
    .from(champions)
    .orderBy(asc(champions.name));
  return rows.map((row) => ({ ...row, portraitUrl: championPortraitUrl(row.slug) }));
}

/** Every champion tag in the catalog, to suggest when a global is entered. */
export async function getKnownTags(): Promise<string[]> {
  const rows = await db().execute<{ tag: string }>(
    sql`select distinct unnest(${champions.tags}) as tag from ${champions} order by 1`,
  );
  return rows.rows.map((row) => row.tag);
}

/** Defenders per battlegroup of every season (index 0 is BG1), for the import list. */
export async function getDefenseCounts(
  seasonIds: readonly number[],
): Promise<Map<number, [number, number, number]>> {
  const result = new Map<number, [number, number, number]>();
  if (seasonIds.length === 0) return result;
  const rows = await db()
    .select({
      seasonId: seasonDefenders.seasonId,
      battlegroup: seasonDefenders.battlegroup,
      total: count(),
    })
    .from(seasonDefenders)
    .where(inArray(seasonDefenders.seasonId, [...seasonIds]))
    .groupBy(seasonDefenders.seasonId, seasonDefenders.battlegroup);
  for (const row of rows) {
    const counts = result.get(row.seasonId) ?? [0, 0, 0];
    counts[row.battlegroup - 1] = row.total;
    result.set(row.seasonId, counts);
  }
  return result;
}

/** Node effects of a tier, by node number. */
export function nodeEffectsOf(tier: number): Record<number, readonly WarNodeAbility[]> {
  const effects: Record<number, readonly WarNodeAbility[]> = {};
  for (const node of getWarNodes(tier as WarTier)) effects[node.id] = node.abilities;
  return effects;
}

export interface MovedPlayer {
  id: number;
  inGameName: string;
  from: number;
  to: number;
}

export async function getMovedPlayers(
  allianceId: number,
  seasonId: number,
  members: readonly { id: number; inGameName: string }[],
): Promise<MovedPlayer[]> {
  const change = await getGroupChange(allianceId, seasonId);
  if (!change) return [];
  return movedWithoutDefense(
    members.map(({ id, inGameName }) => ({ id, inGameName })),
    change.now,
    change.before,
    await getDefenderSpots(seasonId),
  );
}

export type DefensePageData =
  | { kind: "error" }
  | { kind: "no-alliance" }
  | { kind: "no-season" }
  | {
      kind: "ready";
      seasons: SeasonView[];
      season: SeasonView;
      allianceName: string;
      battlegroup: number;
      /** The viewer's player in this alliance, if any. */
      memberId: number | null;
      defenders: DefenderView[];
      globals: SeasonGlobals;
      members: DefenseMember[];
      counts: Map<number, [number, number, number]>;
      nodeEffects: Record<number, readonly WarNodeAbility[]>;
      /** Changed battlegroup with the war in progress and still have to be placed. */
      moved: MovedPlayer[];
    };

/** Everything the defense page shows, for the requested season and battlegroup. */
export async function loadDefensePage(
  requestedSeason: number | undefined,
  requestedBattlegroup: number | undefined,
): Promise<DefensePageData> {
  try {
    const overview = await getAlliance();
    if (!overview) return { kind: "no-alliance" };
    await ensureCalendar(overview.alliance);
    const all = await getSeasons(overview.alliance.id);
    // The open season is the one to plan; the newest one otherwise.
    const season =
      all.find((s) => s.id === requestedSeason) ?? all.find((s) => !s.closed) ?? all[0];
    if (!season) return { kind: "no-season" };
    const memberId = (await getAccess())?.memberId ?? null;
    // While the attack of a war is on the defense follows its battlegroups; after it, today's.
    const placed = inGroups(overview.members, await getSeasonGroups(season.id));
    const battlegroup = pickBattlegroup({
      requested: requestedBattlegroup,
      remembered: (await cookies()).get(BATTLEGROUP_COOKIE)?.value,
      members: placed,
      memberId,
    });
    const [defenders, globals, members, counts] = await Promise.all([
      getSeasonDefenders(season.id),
      getSeasonGlobals(season.id),
      getDefenseMembers(placed.filter((member) => member.battlegroup === battlegroup)),
      getDefenseCounts(all.map((s) => s.id)),
    ]);
    return {
      kind: "ready",
      seasons: all,
      season,
      allianceName: overview.alliance.name,
      battlegroup,
      memberId,
      defenders,
      globals,
      members: [
        ...members,
        // Only a closed season can still hold defenders of removed players.
        ...(await getDisabledPlayers([
          ...new Set(defenders.filter((d) => d.battlegroup === battlegroup).map((d) => d.memberId)),
        ])),
      ],
      counts,
      nodeEffects: nodeEffectsOf(season.currentTier),
      moved: season.closed ? [] : await getMovedPlayers(overview.alliance.id, season.id, placed),
    };
  } catch (error) {
    console.error("Defense unavailable", error);
    return { kind: "error" };
  }
}
