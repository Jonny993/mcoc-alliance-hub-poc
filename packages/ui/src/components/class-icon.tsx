import { Cpu, Dna, Eye, FlaskConical, Orbit, Swords, type LucideIcon } from "lucide-react";
import type { ComponentProps } from "react";

import { cn } from "../lib/cn";
import { classColor, type ChampionClass } from "./champion-card";

/**
 * Original symbols for the six classes (lucide glyphs), not the game's own artwork: the
 * Kabam terms do not allow extracting or redistributing game assets.
 */
export const classIcons: Record<ChampionClass, LucideIcon> = {
  cosmic: Orbit,
  tech: Cpu,
  mutant: Dna,
  skill: Swords,
  science: FlaskConical,
  mystic: Eye,
};

export interface ClassIconProps extends Omit<ComponentProps<"span">, "children"> {
  championClass: ChampionClass;
  /** Icon size in px; the coloured tile is a bit larger. */
  size?: number;
  /** Accessible name. Leave out when the class name is written next to it. */
  label?: string | undefined;
}

/** The class symbol on a tile tinted with the class colour. */
export function ClassIcon({
  championClass,
  size = 18,
  label,
  className,
  style,
  ...props
}: ClassIconProps) {
  const Glyph = classIcons[championClass];
  return (
    <span
      data-slot="class-icon"
      data-class={championClass}
      className={cn("inline-flex shrink-0 items-center justify-center rounded-md", className)}
      style={{
        width: size * 1.6,
        height: size * 1.6,
        color: classColor(championClass),
        background: `color-mix(in srgb, ${classColor(championClass)} 18%, transparent)`,
        border: `1px solid color-mix(in srgb, ${classColor(championClass)} 55%, transparent)`,
        ...style,
      }}
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
      {...props}
    >
      <Glyph aria-hidden size={size} strokeWidth={1.9} />
    </span>
  );
}
