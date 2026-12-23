"use client";

import { useLinkStatus } from "next/link";
import { createPortal } from "react-dom";

import { Loader } from "@mcoc/ui/loader";

import { appLoaderVariant } from "@/lib/brand";

/**
 * Inside a link: the page loader while the page behind that link is loading. The page's own
 * loading screen does not show when the shell stays mounted, so navigation links use this.
 * It is drawn on the body: inside the link, the sidebar's `[&_svg]` size rule shrinks the logo
 * to an icon, and the sidebar's scroll box would be its container.
 */
export function PageLoading() {
  const { pending } = useLinkStatus();
  if (!pending) return null;
  return createPortal(
    <Loader variant={appLoaderVariant} size={120} fullscreen className="bg-bg/80" />,
    document.body,
  );
}
