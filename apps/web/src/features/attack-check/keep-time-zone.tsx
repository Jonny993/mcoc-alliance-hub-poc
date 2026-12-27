"use client";

import { useEffect } from "react";

import { saveTimeZone } from "./actions";

const STORAGE_KEY = "mcoc-time-zone";

/** Tells the server the time zone of the person, only when it changed. Shows nothing. */
export function KeepTimeZone({ userId }: { userId: string }) {
  useEffect(() => {
    const { timeZone } = Intl.DateTimeFormat().resolvedOptions();
    const value = `${userId}:${timeZone}`;
    try {
      if (!timeZone || localStorage.getItem(STORAGE_KEY) === value) return;
      saveTimeZone(timeZone)
        .then((saved) => saved && localStorage.setItem(STORAGE_KEY, value))
        .catch((error: unknown) => console.error("Time zone not saved", error));
    } catch {
      // Private mode: the default time zone applies.
    }
  }, [userId]);
  return null;
}
