import { UsersRound } from "lucide-react";

import { cn } from "../lib/cn";
import { focusTints } from "../lib/focus-tints";
import { ChampionCard, type ChampionCardProps } from "./champion-card";
import { IconChip, RelicArt } from "./effect-icon";

export interface RelicCardEffect {
  name: string;
  iconUrl?: string | undefined;
  /** The source's icon name ("precision"): picks the colour of a stat. */
  icon?: string | undefined;
}

export interface RelicCardProps extends Pick<
  ChampionCardProps,
  "name" | "championClass" | "rarity" | "className"
> {
  /** "Statcast" or "Battlecast". */
  type: string;
  imageUrl?: string | null | undefined;
  /** Prestige at the highest rarity and rank, ready to show; without it the card says it is not known. */
  prestige?: string | undefined;
  /** How many champions the relic is recommended for. */
  champions: number;
  /** Two lines with icon and name (the stats of a Statcast). */
  stats?: readonly RelicCardEffect[];
  /** Icons only (what a Battlecast does): their names are too long for a card. */
  effects?: readonly RelicCardEffect[];
}

/** A relic in the database: a `ChampionCard` with the relic art, what it gives and its prestige. */
export function RelicCard({
  name,
  championClass,
  rarity,
  className,
  type,
  imageUrl,
  prestige,
  champions,
  stats = [],
  effects = [],
}: RelicCardProps) {
  return (
    <ChampionCard
      name={name}
      championClass={championClass}
      rarity={rarity}
      subtitle={championClass ? type : `${type} · all classes`}
      className={cn("h-full", className)}
      wide
      art={<RelicArt url={imageUrl} className="size-[72%] rounded-none border-0 bg-none!" />}
      details={
        <div className="mt-1 flex flex-1 flex-col justify-between gap-2">
          {stats.length > 0 && (
            <ul
              aria-label="Stats"
              className="flex flex-col gap-1 @max-[130px]:flex-row @max-[130px]:gap-1.5"
            >
              {stats.map((stat) => (
                <li key={stat.name} className="flex min-w-0 items-center gap-1.5">
                  <IconChip
                    url={stat.iconUrl}
                    tint={stat.icon ? focusTints[stat.icon] : undefined}
                    className="size-5 @max-[130px]:size-6"
                  />
                  <span className="text-caption text-fg truncate @max-[130px]:sr-only">
                    {stat.name}
                  </span>
                </li>
              ))}
            </ul>
          )}
          {effects.length > 0 && (
            <ul aria-label="Effects" className="flex gap-1.5">
              {effects.map((effect) => (
                <li key={effect.name}>
                  <span className="sr-only">{effect.name}</span>
                  <IconChip url={effect.iconUrl} championClass={championClass} className="size-6" />
                </li>
              ))}
            </ul>
          )}
          <div className="flex items-center justify-between gap-2 @max-[130px]:gap-1">
            {prestige ? (
              <span className="text-body-strong text-accent-ink whitespace-nowrap tabular-nums @max-[130px]:text-[13px]">
                PI {prestige}
              </span>
            ) : (
              <span className="text-caption text-fg-muted leading-6 whitespace-nowrap">
                <span className="@max-[130px]:sr-only">PI unknown</span>
                <span aria-hidden className="hidden @max-[130px]:inline">
                  PI –
                </span>
              </span>
            )}
            <span className="text-caption text-fg-muted flex items-center gap-1 tabular-nums">
              <UsersRound aria-hidden className="size-3.5" />
              {champions}
              <span className="sr-only">
                {champions === 1 ? "champion" : "champions"} it is recommended for
              </span>
            </span>
          </div>
        </div>
      }
    />
  );
}
