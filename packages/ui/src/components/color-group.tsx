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
  defaultOpen = true,
  children,
}: {
  /** Any CSS color: the bar on the left. */
  color: string;
  label: ReactNode;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <li className="border-line bg-surface-2 border-t" style={{ borderLeft: `4px solid ${color}` }}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="text-caption text-fg-muted flex h-8 w-full items-center gap-2 px-3 text-left"
      >
        <Users aria-hidden className="size-4" />
        <span>{label}</span>
        <ChevronDown
          aria-hidden
          className={cn("ml-auto size-4 transition-transform", !open && "-rotate-90")}
        />
      </button>
      {open && <ul>{children}</ul>}
    </li>
  );
}
