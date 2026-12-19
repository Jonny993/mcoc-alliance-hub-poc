"use client";

import { DEFENDERS_PER_MEMBER } from "@mcoc/db/schema";
import { cn } from "@mcoc/ui/lib/cn";
import { Check, ChevronDown } from "lucide-react";
import { useState } from "react";

import { ChampionAvatar } from "@mcoc/ui/champion-avatar";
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
        Rank 5 and 4 champions of the players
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
  const placed = defenders.filter((d) => d.memberId === member.id);
  const placedIds = new Set(placed.map((d) => d.championId));
  const strong = pickableChampions(member.roster, new Set()).filter((e) => e.rank >= 4);
  const r5 = strong.filter((e) => e.rank >= 5).length;
  return (
    <article className="rounded-card border-line bg-surface border p-3">
      <header className="mb-2 flex items-center justify-between gap-2">
        <h3 className="text-body-strong truncate">{member.name}</h3>
        <span className="text-caption text-fg-muted shrink-0 tabular-nums">
          R5 {r5} · R4 {strong.length - r5}
          <span
            className={cn(
              "ml-2 font-semibold",
              placed.length === DEFENDERS_PER_MEMBER ? "text-class-science" : "text-fg",
            )}
          >
            {placed.length}/{DEFENDERS_PER_MEMBER}
          </span>
        </span>
      </header>
      {strong.length === 0 ? (
        <p className="text-small text-fg-muted h-[5.25rem]">
          No rank 4 or 5 champion in the roster.
        </p>
      ) : (
        <ul
          id={`roster-${member.id}`}
          className={cn(
            "flex flex-wrap content-start gap-1.5",
            !open && "h-[5.25rem] overflow-hidden",
          )}
        >
          {strong.map((entry) => {
            const on = placedIds.has(entry.championId);
            return (
              <li
                key={entry.championId}
                title={`${entry.name} ${entry.stars}★ R${entry.rank}${on ? " (on defense)" : ""}`}
                className="relative"
              >
                <ChampionAvatar {...entry} className={cn("size-9", on && "opacity-45")} />
                {on && (
                  <Check
                    aria-label="On defense"
                    className="text-class-science absolute inset-0 m-auto size-5"
                    strokeWidth={3.5}
                  />
                )}
              </li>
            );
          })}
        </ul>
      )}
      <button
        type="button"
        aria-expanded={open}
        aria-controls={`roster-${member.id}`}
        onClick={() => setOpen((value) => !value)}
        className="text-caption text-fg-muted hover:text-fg mt-2 flex h-6 w-full cursor-pointer items-center justify-center gap-1"
      >
        {open ? "Show less" : `Show all ${strong.length}`}
        <ChevronDown
          aria-hidden
          className={cn("size-4 transition-transform", open && "rotate-180")}
        />
      </button>
    </article>
  );
}
