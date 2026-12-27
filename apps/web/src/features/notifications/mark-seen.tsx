"use client";

import { useEffect } from "react";

import { markRead } from "./actions";
import { useNoticeCounts } from "./notice-counts";

/** Opening the list is reading it. The rows keep their mark until the next visit. */
export function MarkSeen({ upTo }: { upTo: number }) {
  const { setUnread } = useNoticeCounts();
  useEffect(() => {
    markRead(upTo).then(
      () => setUnread(0),
      () => {
        // Still new at the next visit.
      },
    );
  }, [upTo, setUnread]);
  return null;
}
