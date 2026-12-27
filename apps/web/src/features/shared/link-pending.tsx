"use client";

import { useLinkStatus } from "next/link";
import type { ReactNode } from "react";

import { Spinner } from "@mcoc/ui/loader";

/**
 * A small spinner for the link it is placed in, while the page behind that link loads. It takes the
 * place of `children` without changing their size, so nothing around it moves.
 * Needed for tabs that stay on the same route (season, battlegroup, sort), where the page
 * loader does not show because the previous view stays until the new one is ready.
 */
export function LinkPending({ children, size = 14 }: { children: ReactNode; size?: number }) {
  const { pending } = useLinkStatus();
  return (
    <span className="relative inline-flex items-center">
      <span className={pending ? "invisible" : "contents"}>{children}</span>
      {pending && (
        <span className="absolute inset-0 flex items-center justify-center">
          <Spinner size={size} label="Loading" />
        </span>
      )}
    </span>
  );
}

/**
 * The same for a link that is a whole card: a spinner over it while what it opens loads. The link
 * must be `relative`.
 */
export function LinkPendingOverlay() {
  const { pending } = useLinkStatus();
  if (!pending) return null;
  return (
    <span className="rounded-card bg-bg/60 absolute inset-0 flex items-center justify-center">
      <Spinner size={28} label="Loading" />
    </span>
  );
}
