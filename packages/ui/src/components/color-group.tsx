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
  listClassName,
  children,
}: {
  /** Any CSS color: the bar on the left. */
  color: string;
  label: ReactNode;
  /** Right after the label, such as a link to the rest of the group. */
  note?: ReactNode;
  /** For the list item, such as spanning the columns of a grid of rows. */
  className?: string;
  /** For the list of rows, such as laying them out in columns. */
  listClassName?: string;
  children: ReactNode;
}) {
  return (
    <li
      className={cn("border-line bg-surface-2 border-t", className)}
      style={{ borderLeft: `4px solid ${color}` }}
    >
      <div className="text-caption text-fg-muted flex h-8 items-center gap-2 px-3">
        <Users aria-hidden className="size-4 shrink-0" />
        <span>{label}</span>
        {note}
      </div>
      <ul className={listClassName}>{children}</ul>
    </li>
  );
}
