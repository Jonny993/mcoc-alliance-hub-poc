"use client";

import { useLinkStatus } from "next/link";
import type { ComponentType } from "react";

import type { NavItem } from "@mcoc/ui/app-nav";
import { Spinner } from "@mcoc/ui/loader";

type NavIcon = NavItem["icon"];

const cache = new WeakMap<NavIcon, NavIcon>();

/**
 * The icon of a menu entry that turns into a small spinner as soon as the entry is tapped, until
 * its page is ready. It must be rendered inside the link (it reads the status of the nearest one).
 * The spinner has the size of the icon, so nothing around it moves. The section loader stays.
 */
function PendingIcon({ Icon, className }: { Icon: NavIcon; className?: string | undefined }) {
  const { pending } = useLinkStatus();
  if (pending) {
    return <Spinner size={22} label="Loading" {...(className ? { className } : {})} />;
  }
  return <Icon aria-hidden {...(className ? { className } : {})} />;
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
