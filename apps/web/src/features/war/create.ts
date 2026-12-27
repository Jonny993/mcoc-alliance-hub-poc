import "server-only";

import { allianceMembers, seasonDefenders, seasons, wars, type War } from "@mcoc/db/schema";
import { and, eq, lt, sql } from "drizzle-orm";

import { db } from "@/lib/db";

export type NewWar = Pick<War, "number" | "tier"> &
  Partial<
    Pick<War, "opponent" | "opponentTag" | "matchmakingAt" | "attackStartedAt" | "attackEndsAt">
  >;

/** Adds a war to a season and does what a new war means for the ones before it. */
export async function createWar(seasonId: number, war: NewWar): Promise<void> {
  // One transaction. Adding the war records who is in which battlegroup (a database trigger).
  await db().batch([
    db()
      .insert(wars)
      .values({ seasonId, ...war })
      // Two people entering at once open it once.
      .onConflictDoNothing(),
    // The new war closes every earlier one, reopened or not.
    db()
      .update(wars)
      .set({ reopenedAt: null })
      .where(and(eq(wars.seasonId, seasonId), lt(wars.number, war.number))),
    // Who changed battlegroup leaves the old defense map; they are not placed again.
    db()
      .delete(seasonDefenders)
      .where(
        and(
          eq(seasonDefenders.seasonId, seasonId),
          sql`exists (select 1 from ${allianceMembers} m where m.id = ${seasonDefenders.memberId}
            and m.battlegroup <> ${seasonDefenders.battlegroup} and m.disabled_at is null)`,
        ),
      ),
    db().update(seasons).set({ currentTier: war.tier }).where(eq(seasons.id, seasonId)),
  ]);
}
