import "server-only";

import { userFlags } from "@mcoc/db/schema";
import { and, eq } from "drizzle-orm";
import { cookies } from "next/headers";

import { getViewer } from "@/features/auth/access";
import { db } from "@/lib/db";

import { BATTLE_DECK_TUTORIAL, ONBOARDING_TOUR, QUICK_FILL_GUIDE } from "./flag-names";

export { BATTLE_DECK_TUTORIAL, ONBOARDING_TOUR, QUICK_FILL_GUIDE };

/**
 * Whether the viewer has seen it. Saved on the account; without one (local open mode) in a cookie
 * of the device. With the database down it counts as not seen: showing it again is harmless.
 */
export async function hasSeen(flag: string): Promise<boolean> {
  const { userId } = await getViewer();
  if (!userId) return (await cookies()).has(flag);
  try {
    const rows = await db()
      .select({ flag: userFlags.flag })
      .from(userFlags)
      .where(and(eq(userFlags.userId, userId), eq(userFlags.flag, flag)))
      .limit(1);
    return rows.length > 0;
  } catch (error) {
    console.error("Flag unavailable", error);
    return false;
  }
}

/** Remembers that the viewer has seen it: on the account, or in a cookie of the device without one. */
export async function markFlagSeen(flag: string): Promise<void> {
  const viewer = await getViewer();
  if (!viewer.signedIn) return;
  if (!viewer.userId) {
    (await cookies()).set(flag, "1", { maxAge: 60 * 60 * 24 * 365 });
    return;
  }
  await db().insert(userFlags).values({ userId: viewer.userId, flag }).onConflictDoNothing();
}
