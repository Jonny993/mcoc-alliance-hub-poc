"use client";

import { DEFENDERS_PER_MEMBER } from "@mcoc/db/schema";
import { cn } from "@mcoc/ui/lib/cn";
import { Check } from "lucide-react";
import { useState } from "react";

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
 * One member: every card has the same height (three rows of champions) and scrolls when the list is
 * longer. The player's 7★ champions of rank 5 and 4 can be filtered by rank.
 */
function MemberCard({
  member,
  defenders,
}: {
  member: DefenseMember;
  defenders: readonly DefenderView[];
}) {
  /** Only one rank is shown at a time; clicking the active one shows both again. */
  const [rank, setRank] = useState<4 | 5 | undefined>();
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

  const rankButton = (value: 4 | 5, count: number) => (
    <button
      type="button"
      aria-pressed={rank === value}
      disabled={count === 0 && rank !== value}
      onClick={() => {
        setRank(rank === value ? undefined : value);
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
          id={`roster-${member.id}`}
          className={cn(
            // Five fixed columns and a fixed height of three rows, so every card looks alike; the
            // scrollbar only appears when the list is longer, and its space is always kept.
            "grid h-[8.5rem] [scrollbar-gutter:stable] grid-cols-5 content-start justify-items-center gap-2 overflow-y-auto",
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
    </article>
  );
}
