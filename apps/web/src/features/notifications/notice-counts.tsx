"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

import { CountBadge } from "@mcoc/ui/badge";

import type { NoticeCounts } from "./queries";

const CountsContext = createContext<{
  counts: Pick<NoticeCounts, "unread" | "waiting">;
  setUnread: (unread: number) => void;
}>({ counts: { unread: 0, waiting: 0 }, setUnread: () => {} });

/** Counts are asked again when the app comes back to the front, at most this often. */
const FRESH_MS = 60_000;

/**
 * The unread notifications and the people waiting to be linked. The server sends them with the
 * page; afterwards they are read again only when the app returns to the front or a push arrives.
 * There is no polling: every read costs database traffic.
 */
export function NoticeCountsProvider({
  initial,
  children,
}: {
  initial: NoticeCounts;
  children: ReactNode;
}) {
  const [counts, setCounts] = useState(initial);
  // The server rendered the shell again: what it says is newer.
  if (initial.at > counts.at) setCounts(initial);
  const readAt = useRef(0);

  const setUnread = useCallback((unread: number) => {
    setCounts((now) => ({ ...now, unread }));
  }, []);

  useEffect(() => {
    readAt.current = Date.now();
    const refresh = async () => {
      readAt.current = Date.now();
      try {
        const response = await fetch("/api/notifications/summary");
        if (response.ok) setCounts((await response.json()) as NoticeCounts);
      } catch {
        // Offline: the counts stay as they are.
      }
    };
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      if (Date.now() - readAt.current > FRESH_MS) void refresh();
    };
    const onMessage = (event: MessageEvent) => {
      if (event.data === "notifications-changed") void refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    // Missing on plain http, as on a phone opening the development server.
    navigator.serviceWorker?.addEventListener("message", onMessage);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      navigator.serviceWorker?.removeEventListener("message", onMessage);
    };
  }, []);

  // The number on the icon of the installed app.
  const { unread } = counts;
  useEffect(() => {
    if (!("setAppBadge" in navigator)) return;
    (unread > 0 ? navigator.setAppBadge(unread) : navigator.clearAppBadge()).catch(() => {
      // Not allowed on this device.
    });
  }, [unread]);

  return <CountsContext value={{ counts, setUnread }}>{children}</CountsContext>;
}

export function useNoticeCounts() {
  return useContext(CountsContext);
}

export const WAITING_LABEL = "waiting to be linked";

/** How many people wait to be linked, next to the entry that leads to them. */
export function WaitingBadge() {
  const { counts } = useNoticeCounts();
  return <CountBadge count={counts.waiting} label={WAITING_LABEL} />;
}
