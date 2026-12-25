import "server-only";

import { seasonDefenders, seasons, warPlayers, wars } from "@mcoc/db/schema";
import { and, desc, eq, lt } from "drizzle-orm";

import { db } from "@/lib/db";

/** Who was in which battlegroup in a war: member id to battlegroup. */
export async function getWarGroups(warId: number): Promise<Map<number, number>> {
  const rows = await db()
    .select({ memberId: warPlayers.memberId, battlegroup: warPlayers.battlegroup })
    .from(warPlayers)
    .where(eq(warPlayers.warId, warId));
  return new Map(rows.map((row) => [row.memberId, row.battlegroup]));
}

/** The groups of the latest war of a season; empty while it has none. */
export async function getSeasonGroups(seasonId: number): Promise<Map<number, number>> {
  const [latest] = await db()
    .select({ id: wars.id })
    .from(wars)
    .where(eq(wars.seasonId, seasonId))
    .orderBy(desc(wars.number))
    .limit(1);
  return latest ? getWarGroups(latest.id) : new Map();
}

/**
 * The groups of the war in progress and of the alliance's war before it, to tell who changed group
 * between the two. Undefined while the season has no war or there is nothing to compare with.
 */
export async function getGroupChange(
  allianceId: number,
  seasonId: number,
): Promise<{ now: Map<number, number>; before: Map<number, number> } | undefined> {
  const [latest] = await db()
    .select({ id: wars.id })
    .from(wars)
    .where(eq(wars.seasonId, seasonId))
    .orderBy(desc(wars.number))
    .limit(1);
  if (!latest) return undefined;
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
