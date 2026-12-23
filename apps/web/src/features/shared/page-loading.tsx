"use client";

import { useLinkStatus } from "next/link";

import { Loader } from "@mcoc/ui/loader";

import { appLoaderVariant } from "@/lib/brand";

/**
 * Inside a link: the page loader while the page behind that link is loading. The page's own
 * loading screen does not show when the shell stays mounted, so navigation links use this.
 */
export function PageLoading() {
  const { pending } = useLinkStatus();
  return pending ? (
    <Loader variant={appLoaderVariant} size={120} fullscreen className="bg-bg/80" />
  ) : null;
}
