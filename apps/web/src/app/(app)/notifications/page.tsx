import { Button } from "@mcoc/ui/button";
import { Notice } from "@mcoc/ui/notice";
import { PageTitle } from "@mcoc/ui/page-title";
import { Settings2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { getViewer } from "@/features/auth/access";
import { timeAgo } from "@/features/notifications/messages";
import { NotificationList } from "@/features/notifications/notification-list";
import { getNotifications } from "@/features/notifications/queries";

export const metadata: Metadata = { title: "Notifications" };
export const dynamic = "force-dynamic";

/** Everything that was sent to the signed-in person, also without push. */
export default async function NotificationsPage() {
  const viewer = await getViewer();
  const list = await getNotifications(viewer).catch((error: unknown) => {
    console.error("Notifications unavailable", error);
    return null;
  });
  const now = new Date();
  const newest = list?.[0];
  const empty = viewer.userId
    ? "Nothing yet. Join requests and the plans your officers share arrive here."
    : "Sign in to receive notifications.";
  return (
    <div className="page-container">
      <PageTitle
        actions={
          viewer.userId && (
            <Button asChild size="icon">
              <Link
                data-back
                href="/settings#notifications"
                aria-label="Notification settings"
                title="Notification settings"
              >
                <Settings2 aria-hidden />
              </Link>
            </Button>
          )
        }
      >
        Notifications
      </PageTitle>
      {list === null ? (
        <Notice role="alert">
          The notifications are not available right now. Try again in a moment.
        </Notice>
      ) : !newest ? (
        <Notice>{empty}</Notice>
      ) : (
        <NotificationList
          // New rows start from what the server says.
          key={newest.id}
          empty={empty}
          entries={list.map(({ createdAt, readAt, ...entry }) => ({
            ...entry,
            when: timeAgo(createdAt, now),
            read: readAt !== null,
          }))}
        />
      )}
    </div>
  );
}
