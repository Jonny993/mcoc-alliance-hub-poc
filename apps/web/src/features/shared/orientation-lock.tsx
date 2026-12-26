"use client";

import { useEffect } from "react";

import { preferredOrientation } from "./orientation";

type Lockable = ScreenOrientation & { lock?: (orientation: string) => Promise<void> };

/**
 * Portrait on phones, landscape on tablets, in the installed app. Only some systems allow it
 * (Android does, iOS does not) and a browser tab never does: elsewhere the screen rotates freely.
 */
export function OrientationLock() {
  useEffect(() => {
    if (!window.matchMedia("(display-mode: standalone)").matches) return;
    const orientation = window.screen.orientation as Lockable | undefined;
    void orientation
      ?.lock?.(preferredOrientation(window.screen.width, window.screen.height))
      .catch(() => {});
  }, []);
  return null;
}
