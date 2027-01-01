"use client";

import { ExternalLink, Play } from "lucide-react";
import { useState, type ReactNode } from "react";

import { cn } from "../lib/cn";
import { type ChampionClass } from "./champion-card";
import { ChampionPortrait } from "./champion-portrait";

export interface FightVideoChampion {
  name: string;
  championClass: ChampionClass;
  imageUrl?: string | null | undefined;
  /** Tried when `imageUrl` fails to load (the wiki picture). */
  fallbackImageUrl?: string | null | undefined;
}

export interface FightVideoCardProps {
  /** The counter that won the fight, and the defender it was filmed against. */
  counter: FightVideoChampion;
  defender: FightVideoChampion;
  /** Address of the embedded player (loaded only once the card is tapped). */
  embedSrc: string;
  /** The video on YouTube, for when the embed cannot play it. */
  watchHref: string;
  /** A few words on how the fight goes. */
  note?: string | undefined;
  /** Badges and the author, under the note. */
  meta?: ReactNode;
  /** Actions on the video, such as remove. */
  actions?: ReactNode;
  className?: string;
}

function Portrait({ champion }: { champion: FightVideoChampion }) {
  return (
    <span
      className="rounded-card bg-surface-2 relative aspect-square h-[68%] overflow-hidden border-2 shadow-lg"
      style={{ borderColor: `var(--class-${champion.championClass})` }}
    >
      {(champion.imageUrl ?? champion.fallbackImageUrl) && (
        <ChampionPortrait
          src={champion.imageUrl ?? champion.fallbackImageUrl ?? ""}
          fallbackSrc={champion.fallbackImageUrl}
          className="size-full object-cover"
        />
      )}
    </span>
  );
}

/**
 * A fight video of the alliance: the counter and the defender side by side, a play button and the
 * few words about the fight. Tapping the poster loads the YouTube player in its place and starts
 * it (on iPhone it opens full screen); nothing from YouTube loads before that.
 */
export function FightVideoCard({
  counter,
  defender,
  embedSrc,
  watchHref,
  note,
  meta,
  actions,
  className,
}: FightVideoCardProps) {
  const [playing, setPlaying] = useState(false);
  return (
    <article
      data-slot="fight-video-card"
      className={cn(
        "border-line bg-surface rounded-card flex flex-col overflow-hidden border",
        className,
      )}
    >
      {playing ? (
        <iframe
          title={`${counter.name} vs ${defender.name}`}
          src={embedSrc}
          className="aspect-video w-full bg-black"
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />
      ) : (
        <button
          type="button"
          onClick={() => setPlaying(true)}
          aria-label={`Play ${counter.name} vs ${defender.name}`}
          className="relative block aspect-video w-full cursor-pointer overflow-hidden bg-[radial-gradient(circle_at_50%_0%,var(--surface-2),var(--bg))]"
        >
          <span className="absolute inset-0 flex items-center justify-between px-5">
            <Portrait champion={counter} />
            <Portrait champion={defender} />
          </span>
          <span className="absolute inset-0 grid place-items-center">
            <span className="grid size-14 place-items-center rounded-full bg-white/90 text-black shadow-lg">
              <Play aria-hidden className="ml-0.5 size-6 fill-current" />
            </span>
          </span>
        </button>
      )}
      <div className="flex min-w-0 flex-col gap-1.5 p-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="min-w-0 truncate text-[15px] font-semibold">
            {counter.name} <span className="text-fg-muted font-normal">vs</span> {defender.name}
          </h3>
          <div className="flex shrink-0 items-center gap-2">
            {actions}
            <a
              href={watchHref}
              target="_blank"
              rel="noreferrer noopener"
              aria-label="Open on YouTube"
              className="text-fg-muted hover:text-fg inline-flex size-6 shrink-0 items-center justify-center"
            >
              <ExternalLink aria-hidden className="size-4" />
            </a>
          </div>
        </div>
        {note && <p className="text-fg-muted text-[13px] whitespace-pre-line">{note}</p>}
        {meta && <div className="flex flex-wrap items-center gap-1.5">{meta}</div>}
      </div>
    </article>
  );
}
