import { notifications } from "@mcoc/db/schema";
import { and, eq, sql } from "drizzle-orm";
import { redirect } from "next/navigation";
import type { Route } from "next";

import { getSessionUser } from "@/features/auth/session";
import { isExpired } from "@/features/notifications/queries";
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
  redirect((found && !found.expired ? found.href : "/notifications") as Route);
}
