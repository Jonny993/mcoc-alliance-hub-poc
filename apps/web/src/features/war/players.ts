import "server-only";

import { allianceMembers, seasonDefenders, seasons, warPlayers, wars } from "@mcoc/db/schema";
import { and, desc, eq, isNull, lt } from "drizzle-orm";

import { db } from "@/lib/db";

import { attackEnded, groupsFrozen } from "./rules";

/** Who was in which battlegroup in a war: member id to battlegroup. */
export async function getWarGroups(warId: number): Promise<Map<number, number>> {
  const rows = await db()
    .select({ memberId: warPlayers.memberId, battlegroup: warPlayers.battlegroup })
    .from(warPlayers)
    .where(eq(warPlayers.warId, warId));
  return new Map(rows.map((row) => [row.memberId, row.battlegroup]));
}

/**
 * The groups the defense follows: those of the latest war of a season while its attack is on, and
 * nothing once it is over, so the members' battlegroups of today count (they plan the next war).
 * Empty while the season has no war.
 */
export async function getSeasonGroups(seasonId: number): Promise<Map<number, number>> {
  const [latest] = await db()
    .select({ id: wars.id, attackEndsAt: wars.attackEndsAt, kind: seasons.kind })
    .from(wars)
    .innerJoin(seasons, eq(seasons.id, wars.seasonId))
    .where(eq(wars.seasonId, seasonId))
    .orderBy(desc(wars.number))
    .limit(1);
  return latest && groupsFrozen(latest, latest.kind) ? getWarGroups(latest.id) : new Map();
}

/** Active members of an alliance and their battlegroup today. */
async function getCurrentGroups(allianceId: number): Promise<Map<number, number>> {
  const rows = await db()
    .select({ id: allianceMembers.id, battlegroup: allianceMembers.battlegroup })
    .from(allianceMembers)
    .where(and(eq(allianceMembers.allianceId, allianceId), isNull(allianceMembers.disabledAt)));
  return new Map(rows.map((row) => [row.id, row.battlegroup]));
}

/**
 * Who changed group and still has to be placed: `before` is the group of the war the defense
 * follows, `now` the group it will have in the next one. While the attack goes on that is the
 * latest war against the one before it; once it is over, or in an off season, the latest war against today's groups.
 * Undefined while the season has no war or there is nothing to compare with.
 */
export async function getGroupChange(
  allianceId: number,
  seasonId: number,
): Promise<{ now: Map<number, number>; before: Map<number, number> } | undefined> {
  const [latest] = await db()
    .select({ id: wars.id, attackEndsAt: wars.attackEndsAt, kind: seasons.kind })
    .from(wars)
    .innerJoin(seasons, eq(seasons.id, wars.seasonId))
    .where(eq(wars.seasonId, seasonId))
    .orderBy(desc(wars.number))
    .limit(1);
  if (!latest) return undefined;
  if (!groupsFrozen(latest, latest.kind)) {
    const [before, now] = await Promise.all([
      getWarGroups(latest.id),
      getCurrentGroups(allianceId),
    ]);
    return { now, before };
  }
  const [previous] = await db()
    .select({ id: wars.id })
    .from(wars)
    .innerJoin(seasons, eq(seasons.id, wars.seasonId))
    .where(and(eq(seasons.allianceId, allianceId), lt(wars.id, latest.id)))
    .orderBy(desc(wars.id))
    .limit(1);
  if (!previous) return undefined;
  const [now, before] = await Promise.all([getWarGroups(latest.id), getWarGroups(previous.id)]);
  return { now, before };
}

/** Who has how many defenders in a season, by battlegroup. */
export async function getDefenderSpots(
  seasonId: number,
): Promise<{ memberId: number; battlegroup: number }[]> {
  return db()
    .select({ memberId: seasonDefenders.memberId, battlegroup: seasonDefenders.battlegroup })
    .from(seasonDefenders)
    .where(eq(seasonDefenders.seasonId, seasonId));
}
