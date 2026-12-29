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
