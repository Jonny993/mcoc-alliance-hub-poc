import "server-only";

import { appMeta, seasons, wars } from "@mcoc/db/schema";
import { latestAttackEnd } from "@mcoc/game-data/calendar";
import { and, eq, gt, inArray, isNotNull, isNull, sql } from "drizzle-orm";

import { parseEndEarly } from "@/features/war/war-end";
import { db } from "@/lib/db";

/** Where the usual end of an alliance's wars is kept, in the app's key and value table. */
const key = (allianceId: number) => `alliance.${allianceId}.war_end_early_minutes`;

export async function getEndEarly(allianceId: number): Promise<number> {
  const [row] = await db()
    .select({ value: appMeta.value })
    .from(appMeta)
    .where(eq(appMeta.key, key(allianceId)))
    .limit(1);
  return parseEndEarly(row?.value);
}

export async function saveEndEarly(allianceId: number, early: number): Promise<void> {
  const value = String(early);
  await db()
    .insert(appMeta)
    .values({ key: key(allianceId), value })
    .onConflictDoUpdate({ target: appMeta.key, set: { value, updatedAt: sql`now()` } });
}

/** The end a war of the calendar has until an officer types the time left. */
export const usualAttackEnd = (opensAt: Date, early: number): Date =>
  new Date(latestAttackEnd(opensAt).getTime() - early * 60_000);

/**
 * Gives the wars in progress of an alliance its usual end, where nobody typed their own.
 */
export async function applyEndTime(allianceId: number, early: number): Promise<void> {
  // 48 hours from matchmaking to the latest end.
  const end = sql`${wars.matchmakingAt} + make_interval(mins => ${48 * 60 - early}::int)`;
  await db()
    .update(wars)
    .set({ attackEndsAt: end })
    .where(
      and(
        eq(wars.attackEndsConfirmed, false),
        isNotNull(wars.matchmakingAt),
        gt(wars.attackEndsAt, sql`now()`),
        sql`${wars.attackEndsAt} is distinct from ${end}`,
        inArray(
          wars.seasonId,
          db()
            .select({ id: seasons.id })
            .from(seasons)
            .where(and(eq(seasons.allianceId, allianceId), isNull(seasons.closedAt))),
        ),
      ),
    );
}
