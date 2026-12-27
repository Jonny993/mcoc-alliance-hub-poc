import type { NotificationKind } from "@mcoc/db/schema";
import { Badge } from "@mcoc/ui/badge";
import { Button } from "@mcoc/ui/button";
import { ListRow } from "@mcoc/ui/list-row";
import { Notice } from "@mcoc/ui/notice";
import { PageTitle } from "@mcoc/ui/page-title";
import { DoorOpen, Map, Settings2, Shield, UserPlus, type LucideIcon } from "lucide-react";
import type { Metadata, Route } from "next";
import Link from "next/link";

import { getViewer } from "@/features/auth/access";
import { MarkSeen } from "@/features/notifications/mark-seen";
import { timeAgo } from "@/features/notifications/messages";
import { getNotifications } from "@/features/notifications/queries";

export const metadata: Metadata = { title: "Notifications" };
export const dynamic = "force-dynamic";

const icons: Record<NotificationKind, LucideIcon> = {
  "join-request": UserPlus,
  accepted: DoorOpen,
  "war-plan": Map,
  "defense-plan": Shield,
};

/** Everything that was sent to the signed-in person, also without push. */
export default async function NotificationsPage() {
  const viewer = await getViewer();
  const list = await getNotifications(viewer).catch((error: unknown) => {
    console.error("Notifications unavailable", error);
    return null;
  });
  const now = new Date();
  const newest = list?.[0];
  return (
    <div className="page-container">
      <PageTitle
        actions={
          viewer.userId && (
            <Button asChild size="icon">
              <Link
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
        <Notice>
          {viewer.userId
            ? "Nothing yet. Join requests and the plans your officers share arrive here."
            : "Sign in to receive notifications."}
        </Notice>
      ) : (
        <>
          <ul className="rounded-card border-line bg-surface overflow-hidden border">
            {list.map((entry) => {
              const Icon = icons[entry.kind] ?? UserPlus;
              return (
                <ListRow
                  key={entry.id}
                  className="hover:bg-surface-2 relative px-4 last:border-b-0"
                  leading={
                    <span className="bg-surface-2 border-line flex size-10 shrink-0 items-center justify-center rounded-md border">
                      <Icon aria-hidden className="text-accent-ink size-5" />
                    </span>
                  }
                  title={
                    // The whole row is the link.
                    <Link href={entry.href as Route} className="after:absolute after:inset-0">
                      {entry.title}
                    </Link>
                  }
                  meta={
                    <>
                      <span className="basis-full">{entry.body}</span>
                      <span className="text-caption">{timeAgo(entry.createdAt, now)}</span>
                    </>
                  }
                  trailing={entry.readAt === null && <Badge tone="accent">New</Badge>}
                />
              );
            })}
          </ul>
          {list.some((entry) => entry.readAt === null) && <MarkSeen upTo={newest.id} />}
        </>
      )}
    </div>
  );
}
