"use client";

import { championClasses, DEFENDERS_PER_MEMBER, type ChampionClass } from "@mcoc/db/schema";
import { cn } from "@mcoc/ui/lib/cn";
import { Check } from "lucide-react";
import { useState, type ReactNode } from "react";

import { ChampionAvatar } from "@mcoc/ui/champion-avatar";
import { ClassIcon } from "@mcoc/ui/class-icon";
import { ChampionHint } from "@mcoc/ui/champion-hint";
import { GlobalMark } from "@mcoc/ui/global-mark";
import { hasGlobal, pickableChampions } from "./rules";
import type { DefenderView, DefenseMember, GlobalView } from "./types";

const CARD_PAGE = 40;

/**
 * One card per member of the battlegroup: how many defenders they have placed (out of five) and
 * their rank 4 and 5 champions, ticked when already on the map.
 */
export function PlayersPanel({
  members,
  defenders,
  defenseGlobal,
  globalIcon,
}: {
  members: readonly DefenseMember[];
  defenders: readonly DefenderView[];
  defenseGlobal: GlobalView | undefined;
  globalIcon: string;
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
        {members.map((member) => {
          const placed = defenders.filter((d) => d.memberId === member.id);
          return (
            <MemberCard
              key={member.id}
              member={member}
              ticked={new Set(placed.map((d) => d.championId))}
              tickNote="On defense"
              counter={
                <span
                  className={cn(
                    "ml-1 font-semibold",
                    placed.length === DEFENDERS_PER_MEMBER ? "text-class-science" : "text-fg",
                  )}
                >
                  {placed.length}/{DEFENDERS_PER_MEMBER}
                </span>
              }
              defenseGlobal={defenseGlobal}
              globalIcon={globalIcon}
            />
          );
        })}
      </div>
    </section>
  );
}

/**
 * One member: every card has the same height (three rows of champions) and scrolls when the list is
 * longer. The player's 7★ champions of rank 5 and 4 can be filtered by rank.
 */
export function MemberCard({
  member,
  ticked,
  tickNote,
  counter,
  hidden = new Set(),
  classFilter = false,
  preselectRank = true,
  defenseGlobal,
  globalIcon,
}: {
  member: DefenseMember;
  /** Champions shown ticked and greyed (on the defense map, or already given a fight). */
  ticked: ReadonlySet<number>;
  /** The tooltip line of a ticked champion. */
  tickNote: string;
  /** What sits at the end of the header, next to the rank filters. */
  counter: ReactNode;
  /** Champions left out of the card altogether (banned, or on this member's defense). */
  hidden?: ReadonlySet<number>;
  /** Offer the six class symbols to show one class only. */
  classFilter?: boolean;
  /** Start on the highest rank (R5); false starts on every rank. */
  preselectRank?: boolean;
  defenseGlobal: GlobalView | undefined;
  globalIcon: string;
}) {
  /** The highest rank is selected by default; clicking the active rank shows every rank. */
  const [choice, setChoice] = useState<number | "all" | undefined>();
  /** Large rosters render a first page only: thousands of portraits at once freeze a phone. */
  const [limit, setLimit] = useState(CARD_PAGE);
  const [championClass, setChampionClass] = useState<ChampionClass | undefined>();
  // Only 7★ champions defend in practice, so the ranks below count them alone.
  const strong = pickableChampions(member.roster, hidden).filter(
    (e) => e.stars === 7 && e.rank >= 4,
  );
  const ofClass =
    championClass === undefined ? strong : strong.filter((e) => e.championClass === championClass);
  const highest = strong.reduce((max, e) => Math.max(max, e.rank), 0);
  const rank = choice === undefined ? (preselectRank && highest > 0 ? highest : "all") : choice;
  // R5 and R4 are always offered; a higher rank (R6...) appears as soon as a champion has it.
  const ranks = [...new Set([5, 4, ...strong.map((e) => e.rank)])].sort((a, b) => b - a);
  const matching = rank === "all" ? ofClass : ofClass.filter((e) => e.rank === rank);
  const shown = matching.slice(0, limit);

  const rankButton = (value: number) => {
    const count = ofClass.filter((e) => e.rank === value).length;
    return (
      <button
        key={value}
        type="button"
        aria-pressed={rank === value}
        disabled={count === 0 && rank !== value}
        onClick={() => {
          setChoice(rank === value ? "all" : value);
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
  };
  return (
    <article className="rounded-card border-line bg-surface border p-3">
      <header className="mb-2 flex items-center justify-between gap-2">
        <h3 className="text-body-strong truncate">{member.name}</h3>
        <span className="text-caption flex shrink-0 items-center gap-1.5 tabular-nums">
          {ranks.map(rankButton)}
          {counter}
        </span>
      </header>
      {classFilter && (
        <div role="group" aria-label="Class" className="mb-2 flex gap-1.5">
          {championClasses.map((value) => (
            <button
              key={value}
              type="button"
              aria-label={value}
              aria-pressed={championClass === value}
              onClick={() => setChampionClass(championClass === value ? undefined : value)}
              className={cn(
                "flex size-9 cursor-pointer items-center justify-center rounded-md border",
                championClass === value
                  ? "border-accent-ink bg-accent-soft"
                  : "border-line hover:border-accent-ink",
                championClass !== undefined && championClass !== value && "opacity-50",
              )}
            >
              <ClassIcon championClass={value} size={20} />
            </button>
          ))}
        </div>
      )}
      {shown.length === 0 ? (
        <p className="text-small text-fg-muted h-[8.5rem]">
          {rank !== "all"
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
            const on = ticked.has(entry.championId);
            const global = hasGlobal(entry, defenseGlobal);
            return (
              <li key={entry.championId} className="relative">
                <ChampionHint
                  {...entry}
                  className="relative"
                  note={hintNote(
                    on ? tickNote : undefined,
                    global ? defenseGlobal?.name : undefined,
                  )}
                >
                  <ChampionAvatar {...entry} className={cn("size-10", on && "opacity-45")} />
                  {global && (
                    <GlobalMark
                      src={globalIcon}
                      data-global
                      className="absolute -bottom-1 -left-1 size-5 drop-shadow-[0_0_2px_rgba(0,0,0,0.9)]"
                    />
                  )}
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
          {matching.length > shown.length && (
            <li className="col-span-5 self-center">
              <button
                type="button"
                onClick={() => {
                  setLimit((n) => n + CARD_PAGE);
                }}
                className="rounded-pill border-line text-caption text-fg-muted hover:text-fg cursor-pointer border px-3 py-1"
              >
                Show more ({matching.length - shown.length})
              </button>
            </li>
          )}
        </ul>
      )}
    </article>
  );
}

/** The extra lines of a champion's tooltip: on defense already, and the season's global it carries. */
function hintNote(tickNote: string | undefined, globalName: string | undefined) {
  if (tickNote === undefined && globalName === undefined) return undefined;
  return (
    <>
      {globalName !== undefined && <span className="block">Has the global: {globalName}</span>}
      {tickNote !== undefined && <span className="block">{tickNote}</span>}
    </>
  );
}
