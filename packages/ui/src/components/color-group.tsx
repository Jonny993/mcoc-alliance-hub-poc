"use client";

import { ChevronDown, Users } from "lucide-react";
import { useState, type ReactNode } from "react";

import { cn } from "../lib/cn";

/**
 * Rows that belong together, such as the players of one person: a colored bar on the side and a
 * header that folds them to one line. It is a list item, for a `<ul>` of rows.
 */
export function ColorGroup({
  color,
  label,
  note,
  defaultOpen = true,
  children,
}: {
  /** Any CSS color: the bar on the left. */
  color: string;
  label: ReactNode;
  /** Right after the label, outside the fold button so it can hold a link. */
  note?: ReactNode;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <li className="border-line bg-surface-2 border-t" style={{ borderLeft: `4px solid ${color}` }}>
      <div className="text-caption text-fg-muted flex h-8 items-center">
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className="flex h-8 shrink-0 items-center gap-2 pr-2 pl-3 text-left"
        >
          <Users aria-hidden className="size-4" />
          <span>{label}</span>
        </button>
        {note}
        <button
          type="button"
          aria-label={open ? "Fold" : "Unfold"}
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className="flex h-8 min-w-8 flex-1 items-center justify-end pr-3"
        >
          <ChevronDown
            aria-hidden
            className={cn("size-4 transition-transform", !open && "-rotate-90")}
          />
        </button>
      </div>
      {open && <ul>{children}</ul>}
    </li>
  );
}
