"use client";

import type { Route } from "next";
import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";

import { BackButton } from "@mcoc/ui/back-button";

import { nextState, type BackState } from "./back-state";
import { FROM_PUSH_COOKIE } from "./push-arrival";

const listeners = new Set<() => void>();
// Later than the write: Next writes the history while React is committing.
const notify = () => queueMicrotask(() => listeners.forEach((listener) => listener()));
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
const state = (): BackState => (window.history.state ?? {}) as BackState;

/** Path of the followed link whose page has not been written to the history yet. */
let following: string | undefined;

/** Watches the history for as long as the app is open. */
function track(): () => void {
  const { history } = window;
  const original = { pushState: history.pushState, replaceState: history.replaceState };
  const wrap =
    (name: keyof typeof original) => (data: unknown, unused: string, url?: string | URL | null) => {
      const path = url ? new URL(url, window.location.href).pathname : window.location.pathname;
      const replace = name === "replaceState";
      const written = nextState(state(), {
        replace,
        samePage: path === window.location.pathname,
        followed: path === following,
      });
      if (!replace) following = undefined;
      // What the caller passes wins: that is how this module writes its own fields.
      original[name].call(history, { ...written, ...(data as object | null) }, unused, url);
      notify();
    };
  history.pushState = wrap("pushState");
  history.replaceState = wrap("replaceState");

  /** A plain tap on a link marked `data-back`: remember where the card was, then let it go. */
  const follow = (event: MouseEvent) => {
    following = undefined;
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    const link = (event.target as Element).closest?.<HTMLAnchorElement>("a[data-back]");
    if (!link) return;
    const card = document.querySelector<HTMLElement>("[data-scroll-key]");
    if (card) {
      const { scrollKey = "", scrollData } = card.dataset;
      const mcocScroll = { key: scrollKey, top: card.scrollTop, data: scrollData };
      history.replaceState({ ...state(), mcocScroll }, "");
    }
    following = link.pathname;
  };
  document.addEventListener("click", follow, true);
  window.addEventListener("popstate", notify);

  if (document.cookie.split("; ").includes(`${FROM_PUSH_COOKIE}=1`)) {
    document.cookie = `${FROM_PUSH_COOKIE}=; path=/; max-age=0`;
    history.replaceState({ ...state(), mcocPush: true }, "");
  }

  return () => {
    Object.assign(history, original);
    document.removeEventListener("click", follow, true);
    window.removeEventListener("popstate", notify);
  };
}

export function TrackBack() {
  useEffect(() => track(), []);
  return null;
}

/** The way back from here: how many entries, "push" for the notifications, or nothing to show. */
function useWayBack(): number | "push" | undefined {
  return useSyncExternalStore(
    subscribe,
    () => state().mcocBack || (state().mcocPush ? "push" : undefined),
    () => undefined,
  );
}

/** The arrow, when the person was brought here by a link or a notification; else `fallback`. */
export function BackArrow({
  fallback = null,
  className,
}: {
  fallback?: React.ReactNode;
  className?: string;
}) {
  const router = useRouter();
  const way = useWayBack();
  if (way === undefined) return fallback;
  return (
    <BackButton
      className={className}
      onClick={() => {
        if (way === "push") router.push("/notifications" as Route);
        else window.history.go(-way);
      }}
    />
  );
}

/** Where the card `key` was scrolled when the person left it by a link; read once, on opening. */
export function useCardScroll(key: string): number | undefined {
  const [top] = useState(() => {
    if (typeof window === "undefined") return undefined;
    const saved = state().mcocScroll;
    return saved?.key === key ? saved.top : undefined;
  });
  return top;
}

/**
 * For a card opened by the page itself, not by the address: what was saved of the card `key` when
 * the person left it by a link, to open it again. Read while rendering; `forgetCard` afterwards.
 */
export function savedCard(key: string): { top: number; data?: string | undefined } | undefined {
  if (typeof window === "undefined") return undefined;
  const saved = state().mcocScroll;
  return saved?.key === key ? saved : undefined;
}

export function forgetCard() {
  if (state().mcocScroll) window.history.replaceState({ ...state(), mcocScroll: undefined }, "");
}
