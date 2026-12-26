import { cn } from "@mcoc/ui/lib/cn";

/** One row of filter chips with its name: stacked on a phone, side by side from the tablet up. */
export function FilterRow({
  label,
  children,
  action,
  wrap = false,
  labelClassName,
  labelFromTablet = false,
}: {
  label: string;
  children: React.ReactNode;
  /** A button at the end of the label (on a phone, at the right of its row). */
  action?: React.ReactNode;
  /** Chips go on to the next line instead of scrolling sideways. */
  wrap?: boolean;
  labelClassName?: string;
  /** No name on a phone: the chips speak for themselves. */
  labelFromTablet?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1 md:flex-row md:items-start md:gap-3">
      <div
        className={cn(
          "flex items-center justify-between gap-2 md:contents",
          labelFromTablet && "max-md:hidden",
        )}
      >
        {/* As tall as one row of chips, so the name stays level with the first row. */}
        <span
          className={cn(
            "text-small text-fg-muted flex shrink-0 items-center md:h-9 md:w-24",
            labelClassName,
          )}
        >
          {label}
        </span>
        {action && <span className="md:order-last">{action}</span>}
      </div>
      <nav
        aria-label={`Filter by ${label.toLowerCase()}`}
        className={cn(
          "flex gap-2 md:mx-0 md:flex-wrap md:px-0 md:pb-0",
          wrap ? "flex-wrap" : "no-scrollbar relative -mx-4 overflow-x-auto px-4 pb-1",
        )}
      >
        {children}
      </nav>
    </div>
  );
}
