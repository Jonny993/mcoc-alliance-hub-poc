import { Users } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "../lib/cn";

/**
 * Rows that belong together, such as the players of one person: a colored bar on the side and a
 * header that says what they have in common. It is a list item, for a `<ul>` of rows.
 */
export function ColorGroup({
  color,
  label,
  note,
  className,
  headerClassName,
  "data-tour": dataTour,
  children,
}: {
  /** Any CSS color: the bar on the left. */
  color: string;
  label: ReactNode;
  /** Right after the label, such as a link to the rest of the group. */
  note?: ReactNode;
  /** For the list item, such as spanning the columns of a grid of rows. */
  className?: string;
  /** For the header, such as the height of a row when the rows around it are in a grid. */
  headerClassName?: string;
  /** Marks the block for a tour. */
  "data-tour"?: string;
  children: ReactNode;
}) {
  return (
    <li
      data-tour={dataTour}
      className={cn("border-line bg-surface-2 border-t", className)}
      style={{ borderLeft: `4px solid ${color}` }}
    >
      <div
        className={cn(
          "text-caption text-fg-muted flex h-8 items-center gap-2 px-3",
          headerClassName,
        )}
      >
        <Users aria-hidden className="size-4 shrink-0" />
        <span>{label}</span>
        {note}
      </div>
      <ul>{children}</ul>
    </li>
  );
}
