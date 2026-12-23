"use client";

import { useEffect, useState } from "react";

/**
 * The part of the page that is really visible. On iPhone the keyboard shrinks the visual viewport
 * and iOS scrolls it, so a fixed panel sized to the layout viewport ends up partly off screen.
 */
export function useVisibleArea(): { top: number; height: number } | undefined {
  const [area, setArea] = useState<{ top: number; height: number }>();
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const update = () => setArea({ top: viewport.offsetTop, height: viewport.height });
    update();
    viewport.addEventListener("resize", update);
    viewport.addEventListener("scroll", update);
    return () => {
      viewport.removeEventListener("resize", update);
      viewport.removeEventListener("scroll", update);
    };
  }, []);
  return area;
}

/**
 * Freezes the page behind the panel. Radix blocks wheel scrolling, but on iOS a drag on a part of
 * the panel that does not scroll still moves the page under it, especially with the keyboard open.
 */
export function useFrozenPage() {
  useEffect(() => {
    const { body } = document;
    const scrollY = window.scrollY;
    const frozen = {
      position: "fixed",
      top: `-${scrollY}px`,
      width: "100%",
      overflow: "hidden",
    } as const;
    const before = Object.fromEntries(
      Object.keys(frozen).map((name) => [name, body.style.getPropertyValue(name)]),
    );
    // "important" because the scroll lock of the dialog sets `position: relative !important`.
    for (const [name, value] of Object.entries(frozen)) {
      body.style.setProperty(name, value, "important");
    }
    return () => {
      for (const [name, value] of Object.entries(before)) {
        if (value) body.style.setProperty(name, value);
        else body.style.removeProperty(name);
      }
      window.scrollTo({ left: 0, top: scrollY, behavior: "instant" });
    };
  }, []);
}
