"use client";

import { useEffect, useState } from "react";

import type { WhatsNewItem } from "./releases";
import { markWhatsNewSeen } from "./actions";
import { WhatsNewSheet } from "./whats-new-sheet";

/** The first start after a release waits this long, so the page and the install sheet come first. */
const SETTLE_MS = 2500;
const RECHECK_MS = 1000;

/** Something else is on screen: a tour, a dialog, a sheet. */
function busy(): boolean {
  return (
    document.documentElement.dataset.tour === "on" ||
    document.querySelector('[role="dialog"]') !== null
  );
}

/** Opens the release sheet once per person, when nothing else is in the way. */
export function WhatsNewPrompt({
  id,
  intro,
  items,
  due,
}: {
  id: string;
  intro: string;
  items: WhatsNewItem[];
  /** Whether it is still to be shown. Kept as it was when the page opened: saving that it was seen re-renders the page with false. */
  due: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [start] = useState(due);

  useEffect(() => {
    if (!start) return;
    let timer: ReturnType<typeof setTimeout>;
    const tryOpen = () => {
      if (busy()) {
        timer = setTimeout(tryOpen, RECHECK_MS);
        return;
      }
      setOpen(true);
      // Marked when shown: a sheet that was seen must not come back after a reload.
      void markWhatsNewSeen(id);
    };
    timer = setTimeout(tryOpen, SETTLE_MS);
    return () => clearTimeout(timer);
  }, [id, start]);

  return <WhatsNewSheet intro={intro} items={items} open={open} onOpenChange={setOpen} />;
}
