"use server";

import { userFlags } from "@mcoc/db/schema";
import { cookies } from "next/headers";

import { getViewer } from "@/features/auth/access";
import { db } from "@/lib/db";

import { BATTLE_DECK_TUTORIAL } from "./flag-names";

/** "Ok, I know how": do not show the Battle Deck tutorial to this account again. */
export async function markBattleDeckTutorialSeen(): Promise<void> {
  const viewer = await getViewer();
  if (!viewer.signedIn) return;
  if (!viewer.userId) {
    (await cookies()).set(BATTLE_DECK_TUTORIAL, "1", { maxAge: 60 * 60 * 24 * 365 });
    return;
  }
  await db()
    .insert(userFlags)
    .values({ userId: viewer.userId, flag: BATTLE_DECK_TUTORIAL })
    .onConflictDoNothing();
}
