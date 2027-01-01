import { Button } from "@mcoc/ui/button";
import { cn } from "@mcoc/ui/lib/cn";
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

import { LinkPending } from "@/features/shared/link-pending";

/**
 * The look of an action next to filter chips: an outlined rectangle in the accent colour with an
 * icon. The chips are filled pills, so an action is never taken for a filter.
 */
export const actionButtonClass =
  "border-accent-ink text-accent-ink hover:bg-accent-soft h-9 rounded-lg bg-transparent px-3 text-control font-semibold";

/** An action that changes the current list in place (reset the order, clear the filters). */
export function ActionLink({
  icon,
  children,
  className,
  ...link
}: { icon: ReactNode; children: ReactNode } & ComponentProps<typeof Link>) {
  return (
    <Button asChild variant="ghost" size="sm" className={cn(actionButtonClass, className)}>
      <Link scroll={false} {...link}>
        <LinkPending size={12}>{icon}</LinkPending>
        {children}
      </Link>
    </Button>
  );
}
