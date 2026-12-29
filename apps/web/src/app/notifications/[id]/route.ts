import { allianceMembers, notifications } from "@mcoc/db/schema";
import { and, eq, isNull, sql } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Route } from "next";

import { playerCookieName } from "@/features/auth/access-rules";
import { getSessionUser } from "@/features/auth/session";
import { isExpired } from "@/features/notifications/queries";
import { FROM_PUSH_COOKIE } from "@/features/shell/push-arrival";
import { db } from "@/lib/db";

/**
 * Where a tap on a push lands: marks that notification as read and goes to its page, which checks
 * the access as always.
 */
export async function GET(_request: Request, { params }: RouteContext<"/notifications/[id]">) {
  const { id } = await params;
  const user = await getSessionUser();
  if (!user) redirect(`/login?next=/notifications/${encodeURIComponent(id)}` as Route);
  if (!/^\d{1,9}$/.test(id)) redirect("/notifications" as Route);
  const [found] = await db()
    .update(notifications)
    .set({ readAt: sql`coalesce(${notifications.readAt}, now())` })
    .where(and(eq(notifications.id, Number(id)), eq(notifications.userId, user.id)))
    .returning({
      href: notifications.href,
      memberId: notifications.memberId,
      expired: isExpired,
    });
  // The notification is for one of the player's players: from here on they play as that one.
  if (found?.memberId) {
    const [player] = await db()
      .select({ allianceId: allianceMembers.allianceId })
      .from(allianceMembers)
      .where(
        and(
          eq(allianceMembers.id, found.memberId),
          eq(allianceMembers.userId, user.id),
          isNull(allianceMembers.disabledAt),
        ),
      )
      .limit(1);
    if (player) {
      (await cookies()).set(playerCookieName(player.allianceId), String(found.memberId), {
        path: "/",
        maxAge: 60 * 60 * 24 * 365,
        sameSite: "lax",
        httpOnly: true,
      });
    }
  }
  // What is over shows as such in the list.
  const href = found && !found.expired ? found.href : "/notifications";
  // The page shows an arrow to the notifications: a push leaves nothing to go back to.
  if (href !== "/notifications") {
    (await cookies()).set(FROM_PUSH_COOKIE, "1", { path: "/", maxAge: 60, sameSite: "lax" });
  }
  redirect(href as Route);
}
