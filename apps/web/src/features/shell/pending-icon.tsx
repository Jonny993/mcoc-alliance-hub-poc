"use client";

import { useLinkStatus } from "next/link";
import type { ComponentType } from "react";

import type { NavItem } from "@mcoc/ui/app-nav";
import { cn } from "@mcoc/ui/lib/cn";

type NavIcon = NavItem["icon"];

const cache = new WeakMap<NavIcon, NavIcon>();

/**
 * The icon of a menu entry that blinks as soon as the entry is tapped, until its page is ready:
 * the tap is seen at once, while the section loader of the page takes over. It must be rendered
 * inside the link (it reads the status of the nearest one). Only the opacity changes, so nothing
 * around it moves.
 */
function PendingIcon({ Icon, className }: { Icon: NavIcon; className?: string | undefined }) {
  const { pending } = useLinkStatus();
  return (
    <Icon
      aria-hidden
      className={cn(
        className,
        pending && "opacity-50 motion-safe:animate-[nav-blink_0.7s_ease-in-out_infinite]",
      )}
    />
  );
}

/** The same component for the same icon, so React keeps it between renders. */
export function withPendingIcon(Icon: NavIcon): NavIcon {
  let wrapped = cache.get(Icon);
  if (!wrapped) {
    const Wrapped: ComponentType<{ className?: string; "aria-hidden"?: boolean }> = ({
      className,
    }) => <PendingIcon Icon={Icon} className={className} />;
    wrapped = Wrapped;
    cache.set(Icon, wrapped);
  }
  return wrapped;
}
