import { Ban } from "lucide-react";
import type { ComponentProps } from "react";

import { cn } from "../lib/cn";
import { classColor, type ChampionClass } from "./champion-card";
import { chipClassName } from "./chip";

/**
 * A champion banned for the selected war. Bans apply to the whole war, all three battlegroups:
 * show them once, above the battlegroup selector. Not interactive.
 */
export function BanChip({
  championClass,
  className,
  children,
  ...props
}: { championClass: ChampionClass } & ComponentProps<"span">) {
  return (
    <span
      data-slot="ban-chip"
      className={cn(chipClassName, "hover:border-line cursor-default font-semibold", className)}
      {...props}
    >
      <Ban role="img" aria-label="Banned" className="text-danger size-4" />
      <span
        aria-hidden
        className="size-[9px] shrink-0 rounded-[2px]"
        style={{ background: classColor(championClass) }}
      />
      {children}
    </span>
  );
}
