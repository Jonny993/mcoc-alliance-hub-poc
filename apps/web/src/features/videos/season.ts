import { seasons } from "@mcoc/db/schema";
import { and, desc, eq, isNull } from "drizzle-orm";

import { db } from "@/lib/db";

/** The season the alliance plays now: the open one, or the latest one. */
export async function currentSeasonNumber(allianceId: number): Promise<number | undefined> {
  const [open] = await db()
    .select({ number: seasons.number })
    .from(seasons)
    .where(and(eq(seasons.allianceId, allianceId), isNull(seasons.closedAt)))
    .limit(1);
  if (open) return open.number;
  const [latest] = await db()
    .select({ number: seasons.number })
    .from(seasons)
    .where(eq(seasons.allianceId, allianceId))
    .orderBy(desc(seasons.createdAt))
    .limit(1);
  return latest?.number;
}
