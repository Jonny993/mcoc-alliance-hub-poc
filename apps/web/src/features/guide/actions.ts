"use server";

import { userFlags } from "@mcoc/db/schema";
import { and, eq } from "drizzle-orm";
import { cookies } from "next/headers";

import { getViewer } from "@/features/auth/access";
import { db } from "@/lib/db";

import { BATTLE_DECK_TUTORIAL, QUICK_FILL_GUIDE } from "./flag-names";
import { markFlagSeen } from "./flags";
import { isTourId, tourFlag, type TourRole } from "./tours";

const markSeen = markFlagSeen;

/** "Ok, I know how": do not show the Battlegrounds Deck tutorial to this account again. */
export async function markBattleDeckTutorialSeen(): Promise<void> {
  await markSeen(BATTLE_DECK_TUTORIAL);
}

/** "Ok, I know how": do not show the quick fill guide to this account again. */
export async function markQuickFillGuideSeen(): Promise<void> {
  await markSeen(QUICK_FILL_GUIDE);
}

/** A tour was shown (finished, skipped or left): do not start it again by itself. */
export async function markTourSeen(id: string, role: TourRole = "member"): Promise<void> {
  if (!isTourId(id) || (role !== "member" && role !== "officer")) return;
  await markSeen(tourFlag(id, role));
  // Whoever has seen the welcome tour as an officer has been welcomed: they land on the war.
  if (id === "roster" && role === "officer") await markSeen(tourFlag(id, "member"));
}

/** The Guide asked to see a tour again: it counts as not seen, so it starts by itself next time. */
export async function forgetTourSeen(id: string, role: TourRole = "member"): Promise<void> {
  if (!isTourId(id) || (role !== "member" && role !== "officer")) return;
  const viewer = await getViewer();
  if (!viewer.signedIn) return;
  const flag = tourFlag(id, role);
  if (!viewer.userId) {
    (await cookies()).delete(flag);
    return;
  }
  await db()
    .delete(userFlags)
    .where(and(eq(userFlags.userId, viewer.userId), eq(userFlags.flag, flag)));
}
