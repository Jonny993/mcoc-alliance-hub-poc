"use client";

import { DEFENDERS_PER_MEMBER } from "@mcoc/db/schema";
import { cn } from "@mcoc/ui/lib/cn";
import { Check, ChevronDown } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";

import { ChampionAvatar } from "@mcoc/ui/champion-avatar";
import { ChampionHint } from "@mcoc/ui/champion-hint";
import { pickableChampions } from "./rules";
import type { DefenderView, DefenseMember } from "./types";

/**
 * One card per member of the battlegroup: how many defenders they have placed (out of five) and
 * their rank 4 and 5 champions, ticked when already on the map.
 */
export function PlayersPanel({
  members,
  defenders,
}: {
  members: readonly DefenseMember[];
  defenders: readonly DefenderView[];
}) {
  return (
    <section aria-labelledby="players-title" className="flex flex-col gap-3">
      <h2
        id="players-title"
        className="heading text-caption text-fg-muted font-bold tracking-[0.1em] uppercase"
      >
        7★ rank 5 and 4 champions of the players
      </h2>
      <div className="grid items-start gap-3 md:grid-cols-2 xl:grid-cols-3">
        {members.map((member) => (
          <MemberCard key={member.id} member={member} defenders={defenders} />
        ))}
      </div>
    </section>
  );
}

/**
 * One member: every card has the same collapsed height (two rows of champions); a click opens the
 * whole list downwards, like an accordion, without moving the other cards.
 */
function MemberCard({
  member,
  defenders,
}: {
  member: DefenseMember;
  defenders: readonly DefenderView[];
}) {
  const [open, setOpen] = useState(false);
  /** Only one rank is shown at a time; clicking the active one shows both again. */
  const [rank, setRank] = useState<4 | 5 | undefined>();
  const [overflowing, setOverflowing] = useState(false);
  const list = useRef<HTMLUListElement>(null);
  const placed = defenders.filter((d) => d.memberId === member.id);
  const placedIds = new Set(placed.map((d) => d.championId));
  // Only 7★ champions defend in practice, so the ranks below count them alone.
  const strong = pickableChampions(member.roster, new Set()).filter(
    (e) => e.stars === 7 && e.rank >= 4,
  );
  const r5 = strong.filter((e) => e.rank >= 5).length;
  const r4 = strong.length - r5;
  const shown =
    rank === undefined ? strong : strong.filter((e) => (rank === 5 ? e.rank >= 5 : e.rank === 4));

  // The "Show all" button is only worth showing when the champions do not fit in two rows.
  useLayoutEffect(() => {
    const element = list.current;
    if (!element) return;
    const measure = () => {
      if (!open) setOverflowing(element.scrollHeight > element.clientHeight + 1);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [open, shown.length]);

  const rankButton = (value: 4 | 5, count: number) => (
    <button
      type="button"
      aria-pressed={rank === value}
      disabled={count === 0 && rank !== value}
      onClick={() => {
        setRank(rank === value ? undefined : value);
        setOpen(false);
      }}
      className={cn(
        "rounded-pill border px-2 py-0.5 tabular-nums",
        rank === value
          ? "border-accent bg-accent text-on-accent font-semibold"
          : "border-line text-fg-muted hover:text-fg hover:border-accent-ink cursor-pointer disabled:cursor-default disabled:opacity-45",
      )}
    >
      R{value} {count}
    </button>
  );
  return (
    <article className="rounded-card border-line bg-surface border p-3">
      <header className="mb-2 flex items-center justify-between gap-2">
        <h3 className="text-body-strong truncate">{member.name}</h3>
        <span className="text-caption flex shrink-0 items-center gap-1.5 tabular-nums">
          {rankButton(5, r5)}
          {rankButton(4, r4)}
          <span
            className={cn(
              "ml-1 font-semibold",
              placed.length === DEFENDERS_PER_MEMBER ? "text-class-science" : "text-fg",
            )}
          >
            {placed.length}/{DEFENDERS_PER_MEMBER}
          </span>
        </span>
      </header>
      {shown.length === 0 ? (
        <p className="text-small text-fg-muted h-[8.5rem]">
          {rank
            ? `No 7★ rank ${rank} champion in the roster.`
            : "No 7★ rank 4 or 5 champion in the roster."}
        </p>
      ) : (
        <ul
          ref={list}
          id={`roster-${member.id}`}
          className={cn(
            // Five fixed columns even when there are fewer champions, so every card looks alike.
            "grid grid-cols-5 content-start justify-items-center gap-2",
            open ? "max-h-[17.5rem] overflow-y-auto" : "h-[8.5rem] overflow-hidden",
          )}
        >
          {shown.map((entry) => {
            const on = placedIds.has(entry.championId);
            return (
              <li key={entry.championId} className="relative">
                <ChampionHint {...entry} className="relative" note={on ? "On defense" : undefined}>
                  <ChampionAvatar {...entry} className={cn("size-10", on && "opacity-45")} />
                  {on && (
                    <Check
                      aria-hidden
                      className="text-class-science absolute inset-0 m-auto size-5"
                      strokeWidth={3.5}
                    />
                  )}
                </ChampionHint>
              </li>
            );
          })}
        </ul>
      )}
      {overflowing || open ? (
        <button
          type="button"
          aria-expanded={open}
          aria-controls={`roster-${member.id}`}
          onClick={() => setOpen((value) => !value)}
          className="text-caption text-fg-muted hover:text-fg mt-2 flex h-6 w-full cursor-pointer items-center justify-center gap-1"
        >
          {open ? "Show less" : `Show all ${shown.length}`}
          <ChevronDown
            aria-hidden
            className={cn("size-4 transition-transform", open && "rotate-180")}
          />
        </button>
      ) : (
        // Same height as the button, so cards with a short list are as tall as the others.
        <div aria-hidden className="mt-2 h-6" />
      )}
    </article>
  );
}
