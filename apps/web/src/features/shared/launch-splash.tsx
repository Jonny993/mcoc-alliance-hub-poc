"use client";

import { useEffect, useState } from "react";

import { Loader } from "@mcoc/ui/loader";

import { appLoaderVariant } from "@/lib/brand";

/** The splash never goes away sooner than this after the page started, so it never just flashes. */
const MIN_VISIBLE_MS = 800;
const FADE_MS = 300;

/**
 * Launch screen of every full page load, on every device, browser and OS. It is part of the
 * first HTML (server rendered, no JS needed to show it) and uses the app loader, so it looks
 * the same as the loader of a section change. Once the app is running it fades out.
 */
export function LaunchSplash() {
  const [phase, setPhase] = useState<"visible" | "fading" | "gone">("visible");

  useEffect(() => {
    const wait = Math.max(0, MIN_VISIBLE_MS - performance.now());
    const fade = window.setTimeout(() => setPhase("fading"), wait);
    const gone = window.setTimeout(() => setPhase("gone"), wait + FADE_MS);
    return () => {
      window.clearTimeout(fade);
      window.clearTimeout(gone);
    };
  }, []);

  if (phase === "gone") return null;
  return (
    <Loader
      fullscreen
      variant={appLoaderVariant}
      size={120}
      className="z-[100] transition-opacity duration-300"
      style={{ opacity: phase === "fading" ? 0 : 1 }}
    />
  );
}
