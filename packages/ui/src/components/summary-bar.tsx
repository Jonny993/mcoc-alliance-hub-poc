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
  /** What the count is, shown above it. */
  countLabel?: string;
}

/**
 * A total that stays at the bottom of the screen while the list above it scrolls. Place it at the
 * end of the page content, inside a flex column: on a page shorter than the screen it is pushed down
 * to the same place.
 *
 * On a phone it is full width and opaque, so nothing shows through or around it, above the bottom
 * menu. From the tablet up it is a compact floating box at the bottom right, inside the content
 * edges. Both lay the figures out the same way: label above, the note on the figure's line, the
 * count after a divider.
 */
export function SummaryBar({
  label,
  value,
  note,
  count,
  countLabel,
  className,
  ...props
}: SummaryBarProps) {
  return (
    <div
      data-slot="summary-bar"
      className={cn(
        "border-line bg-surface sticky z-[5] mt-auto flex items-stretch gap-5 border-y px-4 pt-2.5 pb-3",
        // Stuck to the bottom edge, as wide as the screen area: over the page padding, above the bottom menu on a phone.
        "bottom-[calc(var(--spacing-nav-bottom)+env(safe-area-inset-bottom)/2)] -mx-4 -mb-6",
        "md:bottom-0 md:-mx-6 md:-mb-8 md:border-b-0 md:px-6 lg:-mx-8 lg:px-8",
        // From the tablet up (never a phone in landscape): a floating box, in line with the content.
        "md:not-short:bottom-4 md:not-short:mx-0 lg:not-short:mx-0 lg:not-short:px-5 md:not-short:-mb-4 md:not-short:w-fit md:not-short:self-end",
        "md:not-short:rounded-card md:not-short:border md:not-short:px-5 md:not-short:py-2.5 md:not-short:shadow-xl md:not-short:shadow-black/30",
        className,
      )}
      {...props}
    >
      <div className="flex min-w-0 flex-col">
        <span className="text-caption text-fg-muted truncate">{label}</span>
        <span className="flex min-w-0 items-baseline gap-2">
          <span className="text-stat text-accent-ink tabular-nums">{value}</span>
          {note && <span className="text-caption text-fg-muted truncate">{note}</span>}
        </span>
      </div>
      {count !== undefined && (
        <span className="border-line md:not-short:ml-0 ml-auto flex shrink-0 flex-col border-l pl-5">
          {countLabel && <span className="text-caption text-fg-muted">{countLabel}</span>}
          <span className="text-stat text-right tabular-nums">{count}</span>
        </span>
      )}
    </div>
  );
}
