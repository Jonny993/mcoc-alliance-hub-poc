"use client";

import type { NotificationKind } from "@mcoc/db/schema";
import { Badge } from "@mcoc/ui/badge";
import { Button } from "@mcoc/ui/button";
import { Notice } from "@mcoc/ui/notice";
import { ListRow } from "@mcoc/ui/list-row";
import { cn } from "@mcoc/ui/lib/cn";
import {
  AlarmClock,
  CheckCheck,
  ChevronRight,
  DoorOpen,
  Map,
  Shield,
  Trash2,
  UserPlus,
  type LucideIcon,
} from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

import { markRead, removeNotification } from "./actions";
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
export function NotificationList({
  entries,
  empty,
}: {
  entries: NotificationEntry[];
  /** Said when there is nothing left, also after the last one was deleted. */
  empty: string;
}) {
  const router = useRouter();
  const { setUnread } = useNoticeCounts();
  // Read here, before the server says so.
  const [readNow, setReadNow] = useState<ReadonlySet<number>>(new Set());
  const isRead = (entry: NotificationEntry) =>
    entry.read || entry.expired || entry.handled || readNow.has(entry.id);
  // Deleted here, before the server says so.
  const [removedNow, setRemovedNow] = useState<ReadonlySet<number>>(new Set());
  const shown = entries.filter((entry) => !removedNow.has(entry.id));
  const unread = shown.filter((entry) => !isRead(entry));
  const read = shown.filter(isRead);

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
  // Gone for good, with no way back. If the server fails, the row comes back.
  const remove = (entry: NotificationEntry) => {
    if (!isRead(entry)) setUnread(unread.length - 1);
    setRemovedNow((now) => new Set(now).add(entry.id));
    removeNotification(entry.id).then(
      (done) => {
        if (!done) restore(entry);
      },
      () => restore(entry),
    );
  };
  const restore = (entry: NotificationEntry) => {
    setRemovedNow((now) => {
      const next = new Set(now);
      next.delete(entry.id);
      return next;
    });
    if (!isRead(entry)) setUnread(unread.length);
  };
  const open = (entry: NotificationEntry) => {
    if (isRead(entry)) return;
    setUnread(unread.length - 1);
    // Still unread at the next visit if it fails: the page opens anyway.
    markRead({ id: entry.id }).catch(() => {});
  };

  if (shown.length === 0) return <Notice>{empty}</Notice>;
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
            <Row
              key={entry.id}
              entry={entry}
              unread
              onOpen={() => open(entry)}
              onRemove={() => remove(entry)}
            />
          ))}
        </Section>
      )}
      {read.length > 0 && (
        <Section title="Read">
          {read.map((entry) => (
            <Row key={entry.id} entry={entry} onRemove={() => remove(entry)} />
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
  onRemove,
}: {
  entry: NotificationEntry;
  unread?: boolean;
  onOpen?: () => void;
  onRemove: () => void;
}) {
  const Icon = icons[entry.kind] ?? UserPlus;
  return (
    <ListRow
      aria-disabled={entry.expired || undefined}
      onSwipeRemove={onRemove}
      className="last:border-b-0"
      contentClassName={cn("px-4", !entry.expired && "hover:bg-surface-2")}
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
        <>
          <TrailingState entry={entry} />
          <Button
            size="icon"
            variant="ghost"
            aria-label={`Delete ${entry.title}`}
            title="Delete"
            onClick={onRemove}
            // Above the link that covers the row. Phones swipe instead.
            className="relative z-10 hidden md:inline-flex"
          >
            <Trash2 aria-hidden />
          </Button>
        </>
      }
    />
  );
}

function TrailingState({ entry }: { entry: NotificationEntry }) {
  if (entry.expired) return <Badge>{expiredLabel(entry.kind)}</Badge>;
  return (
    <>
      {entry.handled && <Badge>{HANDLED_LABEL}</Badge>}
      <ChevronRight aria-hidden className="size-4" />
    </>
  );
}
