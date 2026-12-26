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
 * end of the page content, inside a flex column.
 *
 * The same compact floating box at every size, at the bottom right inside the content edges; on a
 * phone it sits above the bottom menu. The note shares the line of the figure.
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
        "border-line bg-surface rounded-card sticky z-[5] mt-3 flex w-fit max-w-full items-stretch gap-5 self-end border px-5 py-2.5 shadow-xl shadow-black/30",
        // Above the bottom menu on a phone; the negative margin takes back the page's bottom space.
        "bottom-[calc(var(--spacing-nav-bottom)+env(safe-area-inset-bottom)/2+0.75rem)] -mb-3",
        "md:bottom-4 md:-mb-4",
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
        <span className="border-line flex shrink-0 flex-col border-l pl-5">
          {countLabel && <span className="text-caption text-fg-muted">{countLabel}</span>}
          <span className="text-stat tabular-nums">{count}</span>
        </span>
      )}
    </div>
  );
}
