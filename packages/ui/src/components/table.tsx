import type { ComponentProps } from "react";

import { cn } from "../lib/cn";

/**
 * Data table. Scrolls sideways inside its wrapper on a narrow screen instead of squeezing columns.
 * Give `containerClassName` a max height (e.g. `max-h-96`) to make a long table scroll inside
 * itself; the header row stays in view.
 */
export function Table({
  className,
  containerClassName,
  ...props
}: ComponentProps<"table"> & { containerClassName?: string }) {
  return (
    <div
      data-slot="table-container"
      className={cn("border-line rounded-card w-full overflow-auto border", containerClassName)}
    >
      <table
        data-slot="table"
        className={cn("text-body text-fg w-full caption-bottom border-collapse", className)}
        {...props}
      />
    </div>
  );
}

export function TableHeader({ className, ...props }: ComponentProps<"thead">) {
  return (
    <thead
      data-slot="table-header"
      className={cn("bg-surface-2 sticky top-0 z-10", className)}
      {...props}
    />
  );
}

export function TableBody({ className, ...props }: ComponentProps<"tbody">) {
  return <tbody data-slot="table-body" className={className} {...props} />;
}

export function TableRow({ className, ...props }: ComponentProps<"tr">) {
  return (
    <tr
      data-slot="table-row"
      className={cn(
        "border-line hover:bg-surface-2/60 aria-selected:bg-accent-soft border-b last:border-b-0",
        className,
      )}
      {...props}
    />
  );
}

export function TableHead({ className, ...props }: ComponentProps<"th">) {
  return (
    <th
      data-slot="table-head"
      scope="col"
      className={cn(
        "text-overline text-fg-muted h-10 px-3 text-left align-middle whitespace-nowrap",
        className,
      )}
      {...props}
    />
  );
}

export function TableCell({ className, ...props }: ComponentProps<"td">) {
  return (
    <td
      data-slot="table-cell"
      className={cn("h-12 px-3 align-middle whitespace-nowrap", className)}
      {...props}
    />
  );
}

export function TableCaption({ className, ...props }: ComponentProps<"caption">) {
  return (
    <caption
      data-slot="table-caption"
      className={cn("text-caption text-fg-muted p-3", className)}
      {...props}
    />
  );
}
