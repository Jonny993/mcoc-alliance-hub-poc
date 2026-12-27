import { notifications } from "@mcoc/db/schema";
import { and, eq, sql } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Route } from "next";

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
    .returning({ href: notifications.href, expired: isExpired });
  // What is over shows as such in the list.
  const href = found && !found.expired ? found.href : "/notifications";
  // The page shows an arrow to the notifications: a push leaves nothing to go back to.
  if (href !== "/notifications") {
    (await cookies()).set(FROM_PUSH_COOKIE, "1", { path: "/", maxAge: 60, sameSite: "lax" });
  }
  redirect(href as Route);
}
