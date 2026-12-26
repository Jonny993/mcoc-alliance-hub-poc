import type { ComponentProps, ReactNode } from "react";

import { cn } from "../lib/cn";

export interface SummaryBarProps extends Omit<ComponentProps<"div">, "children"> {
  label: string;
  /** The figure, already formatted. */
  value: string;
  /** Small text next to the figure, for example how many items are missing. */
  note?: ReactNode;
  /** A count at the end, for example the number of cards. */
  count?: ReactNode;
}

/**
 * A bar that stays at the bottom of the screen above the bottom menu (at the very bottom where
 * there is none): a total that is always in view while the list above it scrolls. Place it at the
 * end of the page content; it sticks while the content above is longer than the screen.
 */
export function SummaryBar({ label, value, note, count, className, ...props }: SummaryBarProps) {
  return (
    <div
      data-slot="summary-bar"
      className={cn(
        "border-line bg-surface rounded-card sticky z-[5] mt-3 flex items-center gap-3 border px-3.5 py-2.5 shadow-[0_-6px_16px_-8px_rgb(0_0_0/0.5)]",
        "bottom-[calc(var(--spacing-nav-bottom)+env(safe-area-inset-bottom)/2+0.75rem)] md:bottom-3",
        className,
      )}
      {...props}
    >
      <div className="flex min-w-0 flex-col">
        <span className="text-caption text-fg-muted truncate">{label}</span>
        <span className="text-stat text-accent-ink tabular-nums">{value}</span>
      </div>
      {note && <span className="text-caption text-fg-muted min-w-0 truncate">{note}</span>}
      {count !== undefined && (
        <span className="border-line bg-surface-2 text-small ml-auto rounded-sm border px-2 py-0.5 tabular-nums">
          {count}
        </span>
      )}
    </div>
  );
}
