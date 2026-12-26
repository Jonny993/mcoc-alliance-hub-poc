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
  /** What the count is: beside it on phone, above it in the floating box. */
  countLabel?: string;
}

/**
 * A total that stays at the bottom of the screen while the list above it scrolls. Place it at the
 * end of the page content.
 *
 * On a phone it is full width and opaque, so nothing shows through or around it, above the bottom
 * menu (it cancels the page's extra bottom space, so it ends flush on the menu); in landscape it is
 * a single line. From the tablet up it is a compact floating box at the bottom right, inside the
 * content edges, with the count under its label (beside it on phone).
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
        "border-line bg-surface sticky z-[5] mt-3 flex items-baseline-last gap-3 border-y px-4 pt-3 pb-3.5",
        // Stuck to the bottom edge, as wide as the screen area: over the page padding, above the bottom menu on a phone.
        "bottom-[calc(var(--spacing-nav-bottom)+env(safe-area-inset-bottom)/2)] -mx-4 -mb-6",
        "md:bottom-0 md:-mx-6 md:-mb-8 md:border-b-0 md:px-6 md:pb-4 lg:-mx-8 lg:px-8",
        // A phone in landscape: one thin line, so the list keeps the height.
        "short:pt-1.5 short:pb-1.5",
        // From the tablet up (never a phone in landscape): a floating box, in line with the content.
        "md:not-short:items-center md:not-short:bottom-4 md:not-short:mx-0 lg:not-short:mx-0 lg:not-short:px-5 md:not-short:-mb-4 md:not-short:w-fit md:not-short:gap-5 md:not-short:self-end",
        "md:not-short:rounded-card md:not-short:border md:not-short:px-5 md:not-short:py-2.5 md:not-short:shadow-xl md:not-short:shadow-black/30",
        className,
      )}
      {...props}
    >
      <div className="short:flex-row short:items-baseline short:gap-2 flex min-w-0 flex-col">
        <span className="text-caption text-fg-muted truncate">{label}</span>
        <span className="flex min-w-0 items-baseline gap-2">
          <span className="text-stat text-accent-ink short:text-body-strong tabular-nums">
            {value}
          </span>
          {/* Phone: beside the figure, so the label keeps the whole line. */}
          {note && (
            <span className="text-caption text-fg-muted md:not-short:hidden truncate">{note}</span>
          )}
        </span>
      </div>
      {note && (
        <span className="text-caption text-fg-muted md:not-short:block hidden min-w-0 truncate">
          {note}
        </span>
      )}
      {count !== undefined && (
        <span className="md:not-short:border-line md:not-short:border-l md:not-short:pl-5 md:not-short:flex-col md:not-short:items-stretch md:not-short:gap-0 ml-auto flex shrink-0 items-baseline gap-1.5">
          {countLabel && <span className="text-caption text-fg-muted">{countLabel}</span>}
          <span className="border-line bg-surface-2 text-small md:not-short:text-stat md:not-short:border-0 md:not-short:bg-transparent md:not-short:p-0 rounded-sm border px-2 py-0.5 tabular-nums">
            {count}
          </span>
        </span>
      )}
    </div>
  );
}
