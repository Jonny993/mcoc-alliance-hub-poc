"use client";

import { Button } from "@mcoc/ui/button";
import { ChampionAvatar } from "@mcoc/ui/champion-avatar";
import { matchesName } from "@mcoc/ui/champion-picker";
import { SearchField } from "@mcoc/ui/input";
import { cn } from "@mcoc/ui/lib/cn";
import { Sheet, SheetContent, SheetTitle } from "@mcoc/ui/sheet";
import { TriangleAlert, X } from "lucide-react";
import { useState, useTransition } from "react";

import { championStats, type DefenseMember } from "@/features/defense/types";

import { saveWarNode } from "./actions";
import { attackerOptions, broughtChampionIds, routeConflicts, type PlayerPlan } from "./rules";
import type { WarNodeView } from "./types";

const heading = "text-caption text-fg-muted font-semibold tracking-[0.08em] uppercase";
const row =
  "border-line bg-surface-2/40 hover:border-accent-ink text-small flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-md border px-2 text-left disabled:cursor-default disabled:opacity-50";

/**
 * One player's fights, to fill them from the player's side: take them off a node, give them a
 * planned counter nobody brings yet, or pick one of their champions and then a node for it. Every
 * tap saves at once, through the same action (and rules) as the node panel.
 */
export function PlayerSheet({
  warId,
  battlegroup,
  member,
  plan,
  nodes,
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
  /** Champions this member has on the season's defense. */
  onDefense: readonly number[];
  banned: ReadonlySet<number>;
  immune: ReadonlySet<number>;
  limit: number;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const [championId, setChampionId] = useState<number | undefined>();
  const [message, setMessage] = useState<string | undefined>();
  const [pending, startTransition] = useTransition();

  const options = attackerOptions({
    roster: member.roster,
    onDefense: new Set(onDefense),
    banned,
    immune,
    brought: broughtChampionIds(nodes, member.id),
    limit,
  });
  const picked = options.find((entry) => entry.championId === championId);
  const matches =
    query.trim() === "" ? [] : options.filter((entry) => matchesName(entry.name, query));
  const byNode = new Map(nodes.map((n) => [n.node, n]));
  const mine = plan.nodes.map((n) => n.node);
  const breaksRoute = (node: number) => routeConflicts([...mine, node]).has(node);

  /** Counters planned without a player that this member can bring. */
  const openCounters = nodes.flatMap((n) => {
    if (!n.attacker || n.attacker.memberId !== null) return [];
    const entry = options.find((o) => o.championId === n.attacker!.champion.id);
    return entry ? [{ node: n, entry }] : [];
  });
  /** Nodes without a counter, those with a known defender first. */
  const freeNodes = Array.from({ length: 50 }, (_, index) => index + 1)
    .filter((node) => !byNode.get(node)?.attacker)
    .sort((a, b) => Number(!byNode.get(a)?.defender) - Number(!byNode.get(b)?.defender));

  const save = (
    node: number,
    attacker: { memberId?: number; championId: number; stars: number } | undefined,
  ) => {
    const current = byNode.get(node);
    const data = new FormData();
    const fields = {
      warId,
      battlegroup,
      node,
      defenderChampionId: current?.defender?.id,
      attackerMemberId: attacker?.memberId,
      attackerChampionId: attacker?.championId,
      attackerStars: attacker?.stars,
      strategy: current?.strategy ?? "",
      videoUrl: current?.videoUrl ?? "",
    };
    for (const [key, value] of Object.entries(fields)) {
      if (value !== undefined) data.set(key, String(value));
    }
    setMessage(undefined);
    startTransition(async () => {
      const result = await saveWarNode({ ok: false }, data);
      if (result.ok) {
        setChampionId(undefined);
        setQuery("");
      } else setMessage(result.message);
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

        <section aria-label="Fights" className="flex shrink-0 flex-col gap-2">
          <h3 className={heading}>Fights</h3>
          {plan.nodes.length === 0 && <p className="text-small text-fg-muted">No fights yet.</p>}
          <ul className="flex flex-col gap-1">
            {plan.nodes.map((n) => (
              <li key={n.node} className="flex items-center gap-3">
                <ChampionAvatar {...n.attacker!.champion} className="size-9" />
                <span className="text-small min-w-0 flex-1 truncate">
                  Node {n.node} · {n.attacker!.champion.name}
                  {n.defender && <span className="text-fg-muted"> vs {n.defender.name}</span>}
                </span>
                <Button
                  size="sm"
                  className="size-11 px-0"
                  disabled={pending}
                  // The counter stays planned on the node; only the player leaves it.
                  aria-label={`Remove ${member.name} from node ${n.node}`}
                  onClick={() => {
                    const { champion, stars } = n.attacker!;
                    save(n.node, stars === null ? undefined : { championId: champion.id, stars });
                  }}
                >
                  <X aria-hidden />
                </Button>
              </li>
            ))}
          </ul>
        </section>

        {openCounters.length > 0 && (
          <section aria-label="Counters without a player" className="flex shrink-0 flex-col gap-2">
            <h3 className={heading}>Counters without a player</h3>
            <ul className="flex flex-col gap-1">
              {openCounters.map(({ node: n, entry }) => (
                <li key={n.node}>
                  <button
                    type="button"
                    className={row}
                    disabled={pending}
                    onClick={() =>
                      save(n.node, {
                        memberId: member.id,
                        championId: entry.championId,
                        stars: entry.stars,
                      })
                    }
                  >
                    <ChampionAvatar {...entry} className="size-9" />
                    <span className="min-w-0 flex-1 truncate">
                      Node {n.node} · {entry.name}
                      {n.defender && <span className="text-fg-muted"> vs {n.defender.name}</span>}
                    </span>
                    {breaksRoute(n.node) && (
                      <span className="text-caption text-danger">Breaks route</span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section aria-label="Add a fight" className="flex shrink-0 flex-col gap-2">
          <h3 className={heading}>Add a fight</h3>
          {picked ? (
            <>
              <div className="flex items-center gap-3">
                <ChampionAvatar {...picked} className="size-9" />
                <span className="text-small min-w-0 flex-1 truncate">
                  {picked.name}: choose the node
                </span>
                <Button size="sm" onClick={() => setChampionId(undefined)}>
                  Change
                </Button>
              </div>
              <ul aria-label="Nodes" className="grid grid-cols-5 gap-1">
                {freeNodes.map((node) => {
                  const defender = byNode.get(node)?.defender;
                  return (
                    <li key={node}>
                      <button
                        type="button"
                        disabled={pending}
                        aria-label={`Node ${node}${defender ? ` vs ${defender.name}` : ""}${breaksRoute(node) ? ", breaks the route" : ""}`}
                        className={cn(
                          "border-line hover:border-accent-ink text-small flex min-h-14 w-full cursor-pointer flex-col items-center justify-center gap-0.5 rounded-md border tabular-nums disabled:opacity-50",
                          breaksRoute(node) && "border-danger text-danger",
                        )}
                        onClick={() =>
                          save(node, {
                            memberId: member.id,
                            championId: picked.championId,
                            stars: picked.stars,
                          })
                        }
                      >
                        {defender && <ChampionAvatar {...defender} className="size-7" />}
                        {node}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </>
          ) : (
            <>
              <SearchField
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
                      className={row}
                      onClick={() => setChampionId(entry.championId)}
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
                  Not available: not owned, on defense, banned or over the limit.
                </p>
              )}
            </>
          )}
        </section>
      </SheetContent>
    </Sheet>
  );
}
