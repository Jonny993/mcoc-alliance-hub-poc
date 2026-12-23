import type { ComponentProps, ReactNode } from "react";

import { cn } from "../lib/cn";

export interface StatTileProps extends Omit<ComponentProps<"div">, "children"> {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
}

/** One number with its label and an optional hint. 2 per row on phone, 3–4 from tablet. */
export function StatTile({ label, value, hint, className, ...props }: StatTileProps) {
  return (
    <div
      data-slot="stat-tile"
      className={cn(
        "border-line bg-surface rounded-card flex min-w-0 flex-col gap-1 border p-3.5",
        className,
      )}
      {...props}
    >
      <span className="text-caption text-fg-muted">{label}</span>
      <span className="heading text-stat text-fg">{value}</span>
      {hint != null && <span className="text-fg-muted text-xs leading-4 font-medium">{hint}</span>}
    </div>
  );
}
