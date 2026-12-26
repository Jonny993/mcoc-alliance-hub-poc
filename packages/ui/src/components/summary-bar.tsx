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
 * A total at the end of a list. On a phone it is a card after the last item. From tablet width it
 * stays at the bottom of the screen, full width and opaque, so nothing shows through or around it.
 * Place it at the end of the page content.
 */
export function SummaryBar({ label, value, note, count, className, ...props }: SummaryBarProps) {
  return (
    <div
      data-slot="summary-bar"
      className={cn(
        "border-line bg-surface rounded-card mt-3 flex items-center gap-3 border px-3.5 py-2.5",
        // From tablet width: stuck to the bottom edge, as wide as the screen area, over the page padding.
        "md:sticky md:bottom-0 md:z-[5] md:-mx-6 md:-mb-8 md:rounded-none md:border-x-0 md:border-b-0 md:px-6 md:pt-3 md:pb-4 lg:-mx-8 lg:px-8",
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
