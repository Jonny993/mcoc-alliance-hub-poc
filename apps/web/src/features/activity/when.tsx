"use client";

import { useHydrated } from "@mcoc/ui/lib/use-hydrated";

function label(date: Date, now: Date): string {
  const time = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" }).format(
    date,
  );
  const day = (value: Date) => new Date(value.getFullYear(), value.getMonth(), value.getDate());
  const days = Math.round((+day(now) - +day(date)) / 86_400_000);
  if (days === 0) return `Today ${time}`;
  if (days === 1) return `Yesterday ${time}`;
  const short = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" }).format(date);
  return `${short} ${time}`;
}

/** A moment in the reader's own time zone: "Today 03:10", "Yesterday 22:41". */
export function When({ at }: { at: string }) {
  // The server does not know the reader's time zone: the text appears once the page is ready.
  const hydrated = useHydrated();
  return <time dateTime={at}>{hydrated ? label(new Date(at), new Date()) : "\u00a0"}</time>;
}

/** How long ago: "just now", "5 min ago", then the day and time. */
/** `now` comes from the server, which also drew the page. */
export function Ago({ at, now }: { at: string; now: number }) {
  const hydrated = useHydrated();
  const date = new Date(at);
  const minutes = Math.floor((now - +date) / 60_000);
  const text =
    minutes < 1 ? "just now" : minutes < 60 ? `${minutes} min ago` : label(date, new Date());
  return <time dateTime={at}>{hydrated ? text : "\u00a0"}</time>;
}

function clock(date: Date): string {
  return new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" }).format(date);
}

/**
 * When a visit happened: the moment it started and, if the person stayed on the section for a
 * while, when the last page was opened: "Today 03:07–03:10".
 */
export function Span({ from, to }: { from: string; to: string }) {
  const hydrated = useHydrated();
  if (!hydrated) return <time dateTime={from}>{"\u00a0"}</time>;
  const start = new Date(from);
  const end = new Date(to);
  const longer = end.getTime() - start.getTime() >= 60_000 && clock(start) !== clock(end);
  return (
    <time dateTime={from}>
      {label(start, new Date())}
      {longer ? `–${clock(end)}` : ""}
    </time>
  );
}
