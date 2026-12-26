import type { ComponentProps } from "react";

import { cn } from "../lib/cn";
import { ChampionPortrait } from "./champion-portrait";
import { ClassIcon } from "./class-icon";

export type ChampionClass = "cosmic" | "tech" | "mutant" | "skill" | "science" | "mystic";

export const championClassLabels: Record<ChampionClass, string> = {
  cosmic: "Cosmic",
  tech: "Tech",
  mutant: "Mutant",
  skill: "Skill",
  science: "Science",
  mystic: "Mystic",
};

/** The class colour as a CSS variable, for anything that has to follow a champion's class. */
export function classColor(championClass: ChampionClass): string {
  return `var(--class-${championClass})`;
}

/** Up to two initials, ignoring a version in brackets: "Captain America (WWII)" → "CA". */
export function championInitials(name: string): string {
  const words = name
    .replace(/\(.*?\)/g, "")
    .trim()
    .split(/[\s-]+/)
    .filter(Boolean);
  const letters = words.length > 1 ? `${words[0]![0]}${words[1]![0]}` : (words[0]?.[0] ?? "?");
  return letters.toUpperCase();
}

export interface ChampionCardProps extends Omit<ComponentProps<"article">, "children"> {
  name: string;
  championClass: ChampionClass;
  /** Top-left tag, for example "7★". */
  rarity?: string | undefined;
  /** Top-right tag, for example "R5". */
  rank?: string | undefined;
  ascension?: `A${number}` | undefined;
  /** Second line; defaults to the class name. */
  subtitle?: string | undefined;
  /** A figure shown at the end of the second line in the accent colour, for example a prestige. */
  value?: string | undefined;
  /** Portrait URL. Without it (or if it fails to load) the initials are shown. */
  imageUrl?: string | null | undefined;
  /** Tried when `imageUrl` fails to load (for example the source site). */
  fallbackImageUrl?: string | null | undefined;
}

/**
 * A champion in a roster or the database. The class colour drives initials and stripe; the ascension tag is white on every class.
 * Shows the portrait when there is one, the initials in the class colour otherwise. The initials
 * sit behind the portrait, so a portrait that fails to load (empty alt, nothing drawn) leaves them
 * visible without any script: the card renders on the server.
 */
export function ChampionCard({
  name,
  championClass,
  rarity,
  rank,
  ascension,
  subtitle,
  value,
  imageUrl,
  fallbackImageUrl,
  className,
  style,
  ...props
}: ChampionCardProps) {
  return (
    <article
      data-slot="champion-card"
      data-class={championClass}
      className={cn(
        "rounded-card border-line bg-surface text-fg relative flex min-w-0 flex-col overflow-hidden border",
        className,
      )}
      style={{ "--cls": classColor(championClass), ...style } as React.CSSProperties}
      {...props}
    >
      <div
        className="relative flex aspect-square items-center justify-center overflow-hidden border-b-2 border-[var(--cls)]"
        style={{
          background:
            "linear-gradient(180deg, color-mix(in srgb, var(--cls) 26%, var(--surface)) 0%, var(--surface) 100%)",
        }}
      >
        <span aria-hidden className="heading text-initials text-[var(--cls)] normal-case">
          {championInitials(name)}
        </span>
        {imageUrl && (
          <ChampionPortrait
            src={imageUrl}
            fallbackSrc={fallbackImageUrl}
            className="absolute inset-0 size-full object-contain"
          />
        )}
        {rarity && (
          <span className="bg-bg/80 text-micro text-fg absolute top-1.5 left-1.5 rounded-sm px-1.5 py-0.5">
            {rarity}
          </span>
        )}
        {rank && (
          <span className="bg-bg/80 text-micro text-fg absolute top-1.5 right-1.5 rounded-sm px-1.5 py-0.5">
            {rank}
          </span>
        )}
        {ascension && (
          <span className="text-micro absolute right-1.5 bottom-1.5 rounded-[4px] bg-white px-1.5 py-0.5 text-black">
            {ascension}
          </span>
        )}
      </div>
      <div className="flex min-w-0 flex-col gap-0.5 px-2.5 pt-2 pb-2.5">
        <h3
          className="line-clamp-2 min-h-9 text-[14px] leading-[18px] font-semibold break-words"
          title={name}
        >
          {name}
        </h3>
        <span className="text-caption text-fg-muted flex min-w-0 items-center gap-1.5">
          <ClassIcon championClass={championClass} size={9} className="rounded-[3px]" />
          <span className="truncate">{subtitle ?? championClassLabels[championClass]}</span>
          {value && (
            <span className="text-body-strong text-accent-ink ml-auto shrink-0 tabular-nums">
              {value}
            </span>
          )}
        </span>
      </div>
    </article>
  );
}
