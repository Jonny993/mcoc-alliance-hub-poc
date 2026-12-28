"use client";

import type { NotificationKind } from "@mcoc/db/schema";
import { Badge } from "@mcoc/ui/badge";
import { Button } from "@mcoc/ui/button";
import { ListRow } from "@mcoc/ui/list-row";
import { cn } from "@mcoc/ui/lib/cn";
import {
  AlarmClock,
  CheckCheck,
  ChevronRight,
  DoorOpen,
  Map,
  Shield,
  UserPlus,
  type LucideIcon,
} from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

import { markRead } from "./actions";
import { expiredLabel, handledBody, HANDLED_LABEL } from "./messages";
import { useNoticeCounts } from "./notice-counts";

const icons: Record<NotificationKind, LucideIcon> = {
  "join-request": UserPlus,
  accepted: DoorOpen,
  "war-plan": Map,
  "defense-plan": Shield,
  "attack-reminder": AlarmClock,
};

export interface NotificationEntry {
  id: number;
  kind: NotificationKind;
  title: string;
  body: string;
  href: string;
  /** "5 min ago", worked out by the server so both sides agree. */
  when: string;
  read: boolean;
  /** What it was about is over: it cannot be opened. */
  expired: boolean;
  /** The person acted on it, but it still opens (the attack question, to change the answer). */
  handled: boolean;
}

/**
 * What is still to read, then the rest. Opening a notification reads it. One that is over, or that
 * the person already dealt with, is never unread.
 */
export function NotificationList({ entries }: { entries: NotificationEntry[] }) {
  const router = useRouter();
  const { setUnread } = useNoticeCounts();
  // Read here, before the server says so.
  const [readNow, setReadNow] = useState<ReadonlySet<number>>(new Set());
  const isRead = (entry: NotificationEntry) =>
    entry.read || entry.expired || entry.handled || readNow.has(entry.id);
  const unread = entries.filter((entry) => !isRead(entry));
  const read = entries.filter(isRead);

  useEffect(() => {
    // A push that arrives while the list is open.
    const onMessage = (event: MessageEvent) => {
      if (event.data === "notifications-changed") router.refresh();
    };
    navigator.serviceWorker?.addEventListener("message", onMessage);
    return () => navigator.serviceWorker?.removeEventListener("message", onMessage);
  }, [router]);

  const readAll = () => {
    const before = readNow;
    setReadNow(new Set(entries.map((entry) => entry.id)));
    markRead({ upTo: Math.max(...entries.map((entry) => entry.id)) }).then(
      () => setUnread(0),
      () => setReadNow(before),
    );
  };
  const open = (entry: NotificationEntry) => {
    if (isRead(entry)) return;
    setUnread(unread.length - 1);
    // Still unread at the next visit if it fails: the page opens anyway.
    markRead({ id: entry.id }).catch(() => {});
  };

  return (
    <>
      {unread.length > 0 && (
        <Section
          title="Unread"
          action={
            <Button size="sm" onClick={readAll}>
              <CheckCheck aria-hidden /> Mark all read
            </Button>
          }
        >
          {unread.map((entry) => (
            <Row key={entry.id} entry={entry} unread onOpen={() => open(entry)} />
          ))}
        </Section>
      )}
      {read.length > 0 && (
        <Section title="Read">
          {read.map((entry) => (
            <Row key={entry.id} entry={entry} />
          ))}
        </Section>
      )}
    </>
  );
}

function Section({
  title,
  action,
  children,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section aria-label={title} className="flex flex-col gap-2">
      <div className="flex min-h-8 items-center justify-between gap-3">
        <h2 className="text-overline text-fg-muted uppercase">{title}</h2>
        {action}
      </div>
      <ul className="rounded-card border-line bg-surface overflow-hidden border">{children}</ul>
    </section>
  );
}

function Row({
  entry,
  unread = false,
  onOpen,
}: {
  entry: NotificationEntry;
  unread?: boolean;
  onOpen?: () => void;
}) {
  const Icon = icons[entry.kind] ?? UserPlus;
  return (
    <ListRow
      aria-disabled={entry.expired || undefined}
      className={cn("relative px-4 last:border-b-0", !entry.expired && "hover:bg-surface-2")}
      leading={
        <span className="bg-surface-2 border-line flex size-10 shrink-0 items-center justify-center rounded-md border">
          <Icon
            aria-hidden
            className={cn("size-5", unread ? "text-accent-ink" : "text-fg-muted")}
          />
        </span>
      }
      title={
        entry.expired ? (
          <span className="text-fg-muted">{entry.title}</span>
        ) : (
          // The whole row is the link.
          <Link
            data-back
            href={entry.href as Route}
            onClick={() => onOpen?.()}
            className="after:absolute after:inset-0"
          >
            {entry.title}
          </Link>
        )
      }
      meta={
        <>
          <span className="basis-full">
            {entry.handled && !entry.expired ? handledBody(entry.kind, entry.body) : entry.body}
          </span>
          <span className="text-caption">{entry.when}</span>
        </>
      }
      trailing={
        entry.expired ? (
          <Badge>{expiredLabel(entry.kind)}</Badge>
        ) : entry.handled ? (
          <>
            <Badge>{HANDLED_LABEL}</Badge>
            <ChevronRight aria-hidden className="size-4" />
          </>
        ) : (
          <ChevronRight aria-hidden className="size-4" />
        )
      }
    />
  );
}
