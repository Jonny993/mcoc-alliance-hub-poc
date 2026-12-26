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
 * A total that stays at the bottom of the screen while the list above it scrolls: full width and
 * opaque, so nothing shows through or around it, above the bottom menu on a phone. Place it at the
 * end of the page content (it cancels the page's extra bottom space, so it ends flush on the menu).
 * On a short screen (a phone in landscape) it is a single line.
 */
export function SummaryBar({ label, value, note, count, className, ...props }: SummaryBarProps) {
  return (
    <div
      data-slot="summary-bar"
      className={cn(
        "border-line bg-surface sticky z-[5] mt-3 flex items-center gap-3 border-y px-4 pt-3 pb-3.5",
        // Stuck to the bottom edge, as wide as the screen area: over the page padding, above the bottom menu on a phone.
        "bottom-[calc(var(--spacing-nav-bottom)+env(safe-area-inset-bottom)/2)] -mx-4 -mb-6",
        "md:bottom-0 md:-mx-6 md:-mb-8 md:border-b-0 md:px-6 md:pb-4 lg:-mx-8 lg:px-8",
        // A phone in landscape: one thin line, so the list keeps the height.
        "short:pt-1.5 short:pb-1.5",
        className,
      )}
      {...props}
    >
      <div className="short:flex-row short:items-baseline short:gap-2 flex min-w-0 flex-col">
        <span className="text-caption text-fg-muted truncate">{label}</span>
        <span className="text-stat text-accent-ink short:text-body-strong tabular-nums">
          {value}
        </span>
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
