"use client";

import { useLinkStatus } from "next/link";

import { Spinner } from "@mcoc/ui/loader";

/**
 * A small spinner for the link it is placed in, while the page behind that link loads.
 * Needed for tabs that stay on the same route (season, battlegroup, sort), where the page
 * loader does not show because the previous view stays until the new one is ready.
 */
export function LinkPending({ size = 14 }: { size?: number }) {
  const { pending } = useLinkStatus();
  return pending ? <Spinner size={size} label="Loading" /> : null;
}
