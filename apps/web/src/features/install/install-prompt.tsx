"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { InstallSheet } from "./install-sheet";
import { canOfferInstall, markAsked, useInstallState } from "./install-store";

/** Android offers its one-tap install a moment after the page loads: wait for it. */
const SETTLE_MS = 2000;

/** Asks once per device, the first time the person is inside an alliance. */
export function InstallPrompt() {
  const state = useInstallState();
  const [open, setOpen] = useState(false);
  // Settings has its own install card and the notification guide: never two sheets at once.
  const pathname = usePathname();
  const due = state !== null && !state.asked && canOfferInstall(state) && pathname !== "/settings";

  useEffect(() => {
    if (!due) return;
    const timer = setTimeout(() => setOpen(true), SETTLE_MS);
    return () => clearTimeout(timer);
  }, [due]);

  if (!state) return null;
  return (
    <InstallSheet
      state={state}
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) markAsked();
      }}
    />
  );
}
