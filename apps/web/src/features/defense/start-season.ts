import "server-only";

import { gamePeriods, seasonDefenders, seasons } from "@mcoc/db/schema";
import { inheritSettings } from "@mcoc/game-data/calendar";
import { and, eq, isNull, sql } from "drizzle-orm";

import { db } from "@/lib/db";

import { candidateColumns, validCandidates } from "./candidates";

export interface NewAllianceSeason {
  number: number;
  kind: "season" | "off_season";
  startsOn: string | null;
  endsOn: string | null;
  plannedWars: number;
  /** The previous season's when not given. */
  attackersPerMember?: number;
}

/**
 * Closes the open season of an alliance and opens a new one with the defense of the previous one
 * copied in (defenders that no longer fit are left out). Globals and bans belong to the game
 * calendar, shared by all alliances.
 */
export async function startAllianceSeason(allianceId: number, input: NewAllianceSeason) {
  const [open] = await db()
    .select()
    .from(seasons)
    .where(and(eq(seasons.allianceId, allianceId), isNull(seasons.closedAt)))
    .limit(1);
  const [latest] = open
    ? [open]
    : await db()
        .select()
        .from(seasons)
        .where(eq(seasons.allianceId, allianceId))
        .orderBy(sql`${seasons.id} desc`)
        .limit(1);

  if (open) {
    await db()
      .update(seasons)
      .set({ closedAt: sql`now()`, endsOn: open.endsOn ?? sql`current_date` })
      .where(eq(seasons.id, open.id));
  }
  let created: { id: number } | undefined;
  try {
    [created] = await db()
      .insert(seasons)
      .values({
        allianceId,
        ...input,
        // No war is opened here: the tier stays the previous season's until a war sets it.
        currentTier: latest?.currentTier ?? 1,
        attackersPerMember: input.attackersPerMember ?? latest?.attackersPerMember ?? 3,
      })
      .returning({ id: seasons.id });
  } catch (error) {
    // Put the previous season back so the alliance is never left without an open one.
    if (open) {
      await db().update(seasons).set({ closedAt: null }).where(eq(seasons.id, open.id));
    }
    throw error;
  }
  if (!created) return undefined;

  // A season typed by hand needs its place in the calendar too, for its globals and bans.
  await db()
    .insert(gamePeriods)
    .values({ number: input.number, kind: input.kind })
    .onConflictDoNothing();
  await inheritSettings(db(), input);

  let skipped = 0;
  let copied = 0;
  if (latest) {
    const previous = await db()
      .select(candidateColumns)
      .from(seasonDefenders)
      .where(eq(seasonDefenders.seasonId, latest.id));
    const plan = await validCandidates(allianceId, previous);
    copied = plan.accepted.length;
    skipped = plan.skipped.length;
    if (plan.accepted.length > 0) {
      await db()
        .insert(seasonDefenders)
        .values(plan.accepted.map((candidate) => ({ ...candidate, seasonId: created.id })));
    }
  }
  return { first: latest === undefined, copied, skipped };
}
