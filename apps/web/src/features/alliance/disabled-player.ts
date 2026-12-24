import { allianceMembers } from "@mcoc/db/schema";
import { and, eq, isNotNull } from "drizzle-orm";

import { db } from "@/lib/db";

/** Whether the account is the player of a removed member anywhere. Such a profile is kept. */
export async function hasDisabledPlayer(userId: string): Promise<boolean> {
  const found = await db()
    .select({ id: allianceMembers.id })
    .from(allianceMembers)
    .where(and(eq(allianceMembers.userId, userId), isNotNull(allianceMembers.disabledAt)))
    .limit(1);
  return found.length > 0;
}
