"use client";

import { useEffect } from "react";

/**
 * iOS Safari can stay scrolled or shifted after the on-screen keyboard closes, so the top of the
 * page can no longer be reached. When a field loses focus, put the page back where it is once the
 * keyboard has gone: re-applying the current scroll position makes iOS recompute the viewport.
 */
export function KeyboardViewportFix() {
  useEffect(() => {
    let timer: number | undefined;
    const isField = (target: EventTarget | null) =>
      target instanceof HTMLElement && target.matches("input, textarea, select, [contenteditable]");
    const onFocusOut = (event: FocusEvent) => {
      if (!isField(event.target)) return;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (isField(document.activeElement)) return;
        window.scrollTo({ left: 0, top: window.scrollY, behavior: "instant" });
      }, 120);
    };
    document.addEventListener("focusout", onFocusOut);
    return () => {
      document.removeEventListener("focusout", onFocusOut);
      window.clearTimeout(timer);
    };
  }, []);
  return null;
}
