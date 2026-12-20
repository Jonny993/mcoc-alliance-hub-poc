"use client";

import { useState, type ReactNode } from "react";

import { cn } from "../lib/cn";
import { AscensionBadge, RankBadge, StarBadge } from "./champion-badges";
import { ChampionAvatar } from "./champion-avatar";
import { championClassLabels, type ChampionClass } from "./champion-card";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";

export interface ChampionHintProps {
  name: string;
  championClass: ChampionClass;
  portraitUrl: string;
  imageUrl: string | null;
  stars: number;
  rank: number | null;
  signature: number | null;
  ascension: number | null;
  /** Extra line under the stats, for example "On defense". */
  note?: ReactNode;
  /** What you hover or tap: usually a portrait. */
  children: ReactNode;
  className?: string;
}

/**
 * A champion's portrait that shows its details on hover or keyboard focus, and keeps them open
 * after a click or tap (a second click, Escape or a click elsewhere closes them): phones have no hover.
 */
export function ChampionHint({
  name,
  championClass,
  portraitUrl,
  imageUrl,
  stars,
  rank,
  signature,
  ascension,
  note,
  children,
  className,
}: ChampionHintProps) {
  const [hover, setHover] = useState(false);
  const [pinned, setPinned] = useState(false);
  return (
    <Popover
      open={hover || pinned}
      onOpenChange={(open) => {
        if (!open) {
          setHover(false);
          setPinned(false);
        }
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          data-slot="champion-hint"
          aria-label={`${name}, ${stars}★${rank ? ` rank ${rank}` : ""}: show details`}
          onPointerEnter={(event) => event.pointerType === "mouse" && setHover(true)}
          onPointerLeave={() => setHover(false)}
          onFocus={(event) => event.currentTarget.matches(":focus-visible") && setHover(true)}
          onBlur={() => setHover(false)}
          onClick={(event) => {
            // Our own toggle: Radix would close the card a hover has already opened.
            event.preventDefault();
            if (pinned) {
              setPinned(false);
              setHover(false);
            } else {
              setPinned(true);
            }
          }}
          className={cn(
            "focus-visible:outline-accent-ink cursor-pointer rounded-full focus-visible:outline-2 focus-visible:outline-offset-2",
            className,
          )}
        >
          {children}
        </button>
      </PopoverTrigger>
      <PopoverContent
        onOpenAutoFocus={(event) => event.preventDefault()}
        onCloseAutoFocus={(event) => event.preventDefault()}
      >
        <div className="flex items-center gap-3">
          <ChampionAvatar
            name={name}
            championClass={championClass}
            portraitUrl={portraitUrl}
            imageUrl={imageUrl}
            className="size-14"
          />
          <div className="flex min-w-0 flex-col gap-1">
            <p className="heading truncate text-[15px] leading-5 font-bold">{name}</p>
            <p className="text-caption text-fg-muted">{championClassLabels[championClass]}</p>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {stars >= 1 && stars <= 7 && <StarBadge stars={stars as 1 | 2 | 3 | 4 | 5 | 6 | 7} />}
          {rank !== null && rank >= 1 && rank <= 6 && (
            <RankBadge rank={rank as 1 | 2 | 3 | 4 | 5 | 6} />
          )}
          {signature !== null && (
            <span className="bg-surface text-fg inline-flex h-5 items-center rounded-sm px-[7px] text-[11px] font-semibold">
              Sig {signature}
            </span>
          )}
          {ascension !== null && ascension >= 1 && ascension <= 4 && (
            <AscensionBadge ascension={ascension as 1 | 2 | 3 | 4} />
          )}
        </div>
        {note && <p className="text-small text-fg-muted mt-2">{note}</p>}
      </PopoverContent>
    </Popover>
  );
}
