import type { ComponentProps } from "react";

import { cn } from "../lib/cn";
import { championClassLabels, type ChampionClass } from "./champion-card";
import { ClassIcon } from "./class-icon";

const badgeClassName =
  "inline-flex h-5 items-center gap-1 rounded-sm bg-surface-2 px-[7px] text-[11px] leading-none font-semibold whitespace-nowrap text-fg";

/** The class of a champion: its colour swatch and name. */
export function ClassBadge({
  championClass,
  className,
  ...props
}: { championClass: ChampionClass } & ComponentProps<"span">) {
  return (
    <span data-slot="class-badge" className={cn(badgeClassName, className)} {...props}>
      <ClassIcon championClass={championClass} size={11} className="rounded-[4px]" />
      {championClassLabels[championClass]}
    </span>
  );
}

/** Star rarity, "7★". Accepts 1 to 7. */
export function StarBadge({
  stars,
  className,
  ...props
}: { stars: 1 | 2 | 3 | 4 | 5 | 6 | 7 } & ComponentProps<"span">) {
  return (
    <span
      data-slot="star-badge"
      aria-label={`${stars} stars`}
      className={cn(badgeClassName, className)}
      {...props}
    >
      <span aria-hidden>{stars}★</span>
    </span>
  );
}

/** Champion rank, "R5". Accepts 1 to 6 (7★ champions go up to R6). */
export function RankBadge({
  rank,
  className,
  ...props
}: { rank: 1 | 2 | 3 | 4 | 5 | 6 } & ComponentProps<"span">) {
  return (
    <span
      data-slot="rank-badge"
      aria-label={`Rank ${rank}`}
      className={cn(badgeClassName, className)}
      {...props}
    >
      <span aria-hidden>R{rank}</span>
    </span>
  );
}

/** Champion ascension, "A2". Accepts 1 to 4 (A1 and A2 exist in the game now, up to A4 later). */
export function AscensionBadge({
  ascension,
  className,
  ...props
}: { ascension: 1 | 2 | 3 | 4 } & ComponentProps<"span">) {
  return (
    <span
      data-slot="ascension-badge"
      aria-label={`Ascension ${ascension}`}
      className={cn(badgeClassName, className)}
      {...props}
    >
      <span aria-hidden>A{ascension}</span>
    </span>
  );
}
