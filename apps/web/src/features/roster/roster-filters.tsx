"use client";

import { Button } from "@mcoc/ui/button";
import { cn } from "@mcoc/ui/lib/cn";
import { ChevronDown, SlidersHorizontal } from "lucide-react";
import { useId, useState, type ReactNode } from "react";

const headingClass = "text-caption text-fg-muted font-semibold tracking-[0.08em] uppercase";

/**
 * The filter and sort rows of the roster. On a phone (either way up) they are closed behind one
 * button, so the champions are on the first screen; with more room they are always open.
 */
export function RosterFilters({ actions, children }: { actions: ReactNode; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <section aria-labelledby={`${id}-title`} className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-3">
        <h2 id={`${id}-title`} className={cn(headingClass, "phone:hidden")}>
          Filters
        </h2>
        <Button
          size="sm"
          className="phone:inline-flex hidden h-9"
          aria-expanded={open}
          aria-controls={`${id}-rows`}
          onClick={() => setOpen(!open)}
        >
          <SlidersHorizontal aria-hidden />
          Filters &amp; sort
          <ChevronDown aria-hidden className={cn("transition-transform", open && "rotate-180")} />
        </Button>
        <div className="flex flex-wrap justify-end gap-2">{actions}</div>
      </div>
      <div id={`${id}-rows`} className={cn("flex flex-col gap-2", !open && "phone:hidden")}>
        {children}
      </div>
    </section>
  );
}
