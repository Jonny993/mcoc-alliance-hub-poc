"use server";

import { allianceMembers } from "@mcoc/db/schema";
import { and, eq, isNull } from "drizzle-orm";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";

import { db } from "@/lib/db";

import { isHubAdminEmail, playerCookieName, TEST_AS_PLAYER_COOKIE } from "./access-rules";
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

/** The hub admin plays with the rights of the active player, or goes back to being admin. */
export async function setTestAsPlayer(on: boolean): Promise<boolean> {
  const user = await getSessionUser();
  if (!user || !isHubAdminEmail(user, process.env.HUB_ADMIN_EMAILS)) return false;
  const jar = await cookies();
  if (on) {
    jar.set(TEST_AS_PLAYER_COOKIE, "1", {
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
      sameSite: "lax",
      httpOnly: true,
    });
  } else {
    jar.delete(TEST_AS_PLAYER_COOKIE);
  }
  revalidatePath("/", "layout");
  return true;
}
