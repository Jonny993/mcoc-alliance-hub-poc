import { cn } from "@mcoc/ui/lib/cn";
import { X } from "lucide-react";

import { BONUSES_PER_NODE } from "./rules";

/** One cross per attack bonus of a node: red once a death took it, faded while it is left. */
export function DeathMarks({ deaths, className }: { deaths: number; className?: string }) {
  return (
    <span
      aria-hidden
      data-deaths
      className={cn("bg-bg flex items-center gap-px rounded-full px-1 py-px", className)}
    >
      {Array.from({ length: BONUSES_PER_NODE }, (_, index) => (
        <X
          key={index}
          strokeWidth={index < deaths ? 4 : 2.5}
          className={cn("size-2.5", index < deaths ? "text-danger" : "text-fg-muted opacity-40")}
        />
      ))}
    </span>
  );
}
