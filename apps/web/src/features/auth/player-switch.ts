"use server";

import { allianceMembers } from "@mcoc/db/schema";
import { and, eq, isNull } from "drizzle-orm";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";

import { db } from "@/lib/db";

import { playerCookieName } from "./access-rules";
import { getSessionUser } from "./session";

/** Remembers on this device which of their players the signed-in account is playing as. */
export async function switchPlayer(memberId: number): Promise<boolean> {
  const user = await getSessionUser();
  if (!user || !Number.isInteger(memberId)) return false;
  const [player] = await db()
    .select({ allianceId: allianceMembers.allianceId })
    .from(allianceMembers)
    .where(
      and(
        eq(allianceMembers.id, memberId),
        eq(allianceMembers.userId, user.id),
        isNull(allianceMembers.disabledAt),
      ),
    )
    .limit(1);
  if (!player) return false;
  (await cookies()).set(playerCookieName(player.allianceId), String(memberId), {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
    httpOnly: true,
  });
  revalidatePath("/", "layout");
  return true;
}
