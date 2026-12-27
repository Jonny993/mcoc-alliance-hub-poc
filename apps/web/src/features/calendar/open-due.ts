import "server-only";

import { alliances } from "@mcoc/db/schema";
import { isNull } from "drizzle-orm";

import { db } from "@/lib/db";

import { openCurrentWar } from "./sync";

/** Opens what the calendar says is on for every alliance that was not deleted, without waiting for a visit. */
export async function openDueWars(now: Date): Promise<{ alliances: number; failed: number }> {
  const all = await db().select().from(alliances).where(isNull(alliances.archivedAt));
  let failed = 0;
  // One at a time: each is a few small queries, and one failing leaves the others alone.
  for (const alliance of all) {
    try {
      await openCurrentWar(alliance, now);
    } catch (error) {
      failed += 1;
      console.error(`War not opened for alliance ${alliance.id}`, error);
    }
  }
  return { alliances: all.length, failed };
}
