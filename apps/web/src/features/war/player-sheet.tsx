"use client";

import { Button } from "@mcoc/ui/button";
import { ChampionAvatar } from "@mcoc/ui/champion-avatar";
import { matchesName } from "@mcoc/ui/champion-picker";
import { SearchField } from "@mcoc/ui/input";
import { Sheet, SheetContent, SheetTitle } from "@mcoc/ui/sheet";
import { TriangleAlert, X } from "lucide-react";
import { useRef, useState, useTransition } from "react";

import type { DefenseActionState } from "@/features/defense/actions";
import { championStats, type DefenseMember } from "@/features/defense/types";

import { addTeamChampion, removeTeamChampion, saveWarNode } from "./actions";
import { attackerOptions, broughtChampionIds, type PlayerPlan } from "./rules";
import type { WarNodeView, WarTeams } from "./types";

const heading = "text-caption text-fg-muted font-semibold tracking-[0.08em] uppercase";

/**
 * One player's team in a war: add the champions they bring (no node needed, one may come only for
 * its synergy) and remove them. Nodes are assigned from the map; from here the player can only be
 * taken off one. Every tap saves at once.
 */
export function PlayerSheet({
  warId,
  battlegroup,
  member,
  plan,
  nodes,
  teams,
  onDefense,
  banned,
  immune,
  limit,
  onClose,
}: {
  warId: number;
  battlegroup: number;
  member: DefenseMember;
  plan: PlayerPlan;
  /** Every node of this battlegroup that holds something. */
  nodes: readonly WarNodeView[];
  teams: WarTeams;
  /** Champions this member has on the season's defense. */
  onDefense: readonly number[];
  banned: ReadonlySet<number>;
  immune: ReadonlySet<number>;
  limit: number;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const [message, setMessage] = useState<string | undefined>();
  const [pending, startTransition] = useTransition();
  const search = useRef<HTMLInputElement>(null);

  const brought = broughtChampionIds(nodes, member.id, undefined, teams);
  /** Champions that can still join: not the ones already in the team. */
  const options = attackerOptions({
    roster: member.roster,
    onDefense: new Set(onDefense),
    banned,
    immune,
    brought,
    limit,
  }).filter((entry) => !brought.has(entry.championId));
  const full = brought.size >= limit;
  const matches =
    full || query.trim() === "" ? [] : options.filter((entry) => matchesName(entry.name, query));

  const run = (
    action: (previous: DefenseActionState, data: FormData) => Promise<DefenseActionState>,
    fields: Record<string, string | number | undefined>,
  ) => {
    const data = new FormData();
    for (const [key, value] of Object.entries({ warId, battlegroup, ...fields })) {
      if (value !== undefined) data.set(key, String(value));
    }
    setMessage(undefined);
    startTransition(async () => {
      const result = await action({ ok: false }, data);
      if (!result.ok) setMessage(result.message);
    });
  };

  /** Takes the player off a node; the counter stays planned there. */
  const leave = (node: WarNodeView) => {
    const { champion, stars } = node.attacker!;
    run(saveWarNode, {
      node: node.node,
      defenderChampionId: node.defender?.id,
      attackerChampionId: stars === null ? undefined : champion.id,
      attackerStars: stars ?? undefined,
      strategy: node.strategy,
      videoUrl: node.videoUrl,
    });
  };

  return (
    <Sheet open onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="right" className="w-[min(100vw,460px)] overflow-y-auto">
        <SheetTitle>{member.name}</SheetTitle>
        <p className="text-small text-fg-muted" aria-live="polite">
          {plan.path ? `Path ${plan.path} · ` : ""}
          {plan.champions.length}/{limit} champions{pending ? " · Saving…" : ""}
        </p>

        {message && (
          <p role="alert" className="text-small text-danger flex items-start gap-2">
            <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" /> {message}
          </p>
        )}

        <section aria-label="Team" className="flex shrink-0 flex-col gap-2">
          <h3 className={heading}>Team</h3>
          {plan.champions.length === 0 && (
            <p className="text-small text-fg-muted">No champions yet.</p>
          )}
          <ul className="flex flex-col gap-2">
            {plan.champions.map((champion) => {
              const fights = plan.nodes.filter((n) => n.attacker!.champion.id === champion.id);
              return (
                <li key={champion.id} className="flex items-center gap-3">
                  <ChampionAvatar {...champion} className="size-9" />
                  <span className="text-small min-w-0 flex-1">
                    <span className="block truncate">{champion.name}</span>
                    <span className="mt-1 flex flex-wrap gap-1">
                      {fights.length === 0 && (
                        <span className="text-caption text-fg-muted">No node</span>
                      )}
                      {fights.map((n) => (
                        <Button
                          key={n.node}
                          size="sm"
                          disabled={pending}
                          aria-label={`Remove ${member.name} from node ${n.node}`}
                          onClick={() => leave(n)}
                        >
                          Node {n.node} <X aria-hidden />
                        </Button>
                      ))}
                    </span>
                  </span>
                  {fights.length === 0 && (
                    <Button
                      size="sm"
                      className="size-11 px-0"
                      disabled={pending}
                      aria-label={`Remove ${champion.name} from the team`}
                      onClick={() =>
                        run(removeTeamChampion, { memberId: member.id, championId: champion.id })
                      }
                    >
                      <X aria-hidden />
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        </section>

        <section aria-label="Add a champion" className="flex shrink-0 flex-col gap-2">
          <h3 className={heading}>Add a champion</h3>
          {full ? (
            <p className="text-small text-fg-muted">The team is complete.</p>
          ) : (
            <>
              <SearchField
                ref={search}
                aria-label={`Search a champion of ${member.name}`}
                placeholder="Search one of their champions"
                autoComplete="off"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
              <ul aria-label="Champions" className="flex flex-col gap-1">
                {matches.map((entry) => (
                  <li key={entry.championId}>
                    <button
                      type="button"
                      disabled={pending}
                      className="border-line bg-surface-2/40 hover:border-accent-ink text-small flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-md border px-2 text-left disabled:cursor-default disabled:opacity-50"
                      // The search keeps the focus (and the phone keyboard) for the next one.
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => {
                        setQuery("");
                        search.current?.focus();
                        run(addTeamChampion, {
                          memberId: member.id,
                          championId: entry.championId,
                        });
                      }}
                    >
                      <ChampionAvatar {...entry} className="size-9" />
                      <span className="min-w-0 flex-1 truncate">{entry.name}</span>
                      <span className="text-caption text-fg-muted shrink-0">
                        {entry.stars}★ {championStats(entry)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              {query.trim() !== "" && matches.length === 0 && (
                <p className="text-small text-fg-muted">
                  Not available: not owned, already in the team, on defense or banned.
                </p>
              )}
            </>
          )}
        </section>
      </SheetContent>
    </Sheet>
  );
}
