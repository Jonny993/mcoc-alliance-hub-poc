"use client";

import { Badge } from "@mcoc/ui/badge";
import { Button } from "@mcoc/ui/button";
import { ChampionAvatar } from "@mcoc/ui/champion-avatar";
import { matchesName } from "@mcoc/ui/champion-picker";
import { ChampionSearch } from "@mcoc/ui/champion-search";
import { ConfirmDialog } from "@mcoc/ui/confirm-dialog";
import { Panel, PanelBody, PanelFooter, PanelHeader } from "@mcoc/ui/panel";
import { Save, TriangleAlert, X } from "lucide-react";
import { useState, useTransition } from "react";

import { championStats, type DefenseMember, type OwnedChampion } from "@/features/defense/types";

import { saveWarTeam } from "./actions";
import {
  attackerOptions,
  broughtChampionIds,
  playerPlans,
  withTeamDraft,
  type TeamDraft,
} from "./rules";
import type { WarNodeView, WarTeams } from "./types";

const heading = "text-caption text-fg-muted font-semibold tracking-[0.08em] uppercase";

/**
 * One player's team in a war: add the champions they bring (no node needed, one may come only for
 * its synergy) and remove them. Nodes are assigned from the map; from here the player can only be
 * taken off one. Nothing is written until "Save team".
 */
export function PlayerSheet({
  warId,
  battlegroup,
  member,
  nodes,
  teams,
  onDefense,
  banned,
  immune,
  limit,
  onClose,
  onSaving,
}: {
  warId: number;
  battlegroup: number;
  member: DefenseMember;
  /** Every node of this battlegroup that holds something. */
  nodes: readonly WarNodeView[];
  teams: WarTeams;
  /** Champions this member has on the season's defense. */
  onDefense: readonly number[];
  banned: ReadonlySet<number>;
  immune: ReadonlySet<number>;
  limit: number;
  onClose: () => void;
  /** The map is being updated: true when a save starts, false if it failed. */
  onSaving?: (saving: boolean) => void;
}) {
  const [query, setQuery] = useState("");
  const [message, setMessage] = useState<string | undefined>();
  const [pending, startTransition] = useTransition();

  const [draft, setDraft] = useState<TeamDraft>({ add: [], remove: [], leave: [] });
  const [asking, setAsking] = useState(false);
  const changed = draft.add.length + draft.remove.length + draft.leave.length > 0;

  /** Everything below shows the team as it will be once saved. */
  const next = withTeamDraft(nodes, teams, member.id, draft);
  const plan = playerPlans([member], next.nodes, limit, next.teams)[0]!;
  const brought = broughtChampionIds(next.nodes, member.id, undefined, next.teams);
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

  const inSavedTeam = (id: number) => (teams[member.id] ?? []).some((c) => c.id === id);

  const add = (entry: OwnedChampion) => {
    const id = entry.championId;
    setDraft(
      inSavedTeam(id)
        ? { ...draft, remove: draft.remove.filter((removed) => removed !== id) }
        : { ...draft, add: [...draft.add, { ...entry, id }] },
    );
  };
  const remove = (id: number) =>
    setDraft({
      ...draft,
      add: draft.add.filter((champion) => champion.id !== id),
      remove: inSavedTeam(id) ? [...draft.remove, id] : draft.remove,
    });
  /** Takes the player off a node; the counter stays planned there. */
  const leave = (node: number) => setDraft({ ...draft, leave: [...draft.leave, node] });

  const save = () => {
    const data = new FormData();
    data.set("warId", String(warId));
    data.set("battlegroup", String(battlegroup));
    data.set("memberId", String(member.id));
    data.set("add", JSON.stringify(draft.add.map((champion) => champion.id)));
    data.set("remove", JSON.stringify(draft.remove));
    data.set("leave", JSON.stringify(draft.leave));
    setMessage(undefined);
    onSaving?.(true);
    startTransition(async () => {
      const result = await saveWarTeam({ ok: false }, data);
      if (result.ok) onClose();
      else {
        onSaving?.(false);
        setMessage(result.message);
      }
    });
  };

  return (
    <>
      <Panel onClose={() => (changed ? setAsking(true) : onClose())}>
        <PanelHeader title={member.name} />
        <PanelBody>
          {member.disabled && (
            <p className="text-small text-fg-muted flex items-center gap-2">
              <Badge tone="danger">Disabled</Badge>
              What was planned stays. Nothing new can be added.
            </p>
          )}
          <p className="text-small text-fg-muted" aria-live="polite">
            {plan.path ? `Path ${plan.path} · ` : ""}
            {plan.champions.length}/{limit} champions
          </p>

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
                            onClick={() => leave(n.node)}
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
                        onClick={() => remove(champion.id)}
                      >
                        <X aria-hidden />
                      </Button>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>

          <section
            aria-label="Add a champion"
            className={member.disabled ? "hidden" : "flex shrink-0 flex-col gap-2"}
          >
            <h3 className={heading}>Add a champion</h3>
            {member.disabled ? null : full ? (
              <p className="text-small text-fg-muted">The team is complete.</p>
            ) : (
              <ChampionSearch
                autoFocus={!changed}
                label={`Search a champion of ${member.name}`}
                placeholder="Search one of their champions"
                listLabel="Champions"
                // The search keeps the focus (and the phone keyboard) for the next one.
                keepFocus
                query={query}
                onQueryChange={setQuery}
                results={matches}
                resultKey={(entry) => entry.championId}
                row={(entry) => ({
                  champion: entry,
                  detail: `${entry.stars}★ ${championStats(entry)}`,
                })}
                busy={pending}
                onPick={add}
                empty="Not available: not owned, already in the team, on defense or banned."
              />
            )}
          </section>
        </PanelBody>
        <PanelFooter
          message={
            message && (
              <p role="alert" className="text-small text-danger flex items-start gap-2">
                <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" /> {message}
              </p>
            )
          }
        >
          <Button
            variant="primary"
            className="flex-1"
            loading={pending}
            disabled={!changed}
            onClick={save}
          >
            <Save aria-hidden /> Save team
          </Button>
        </PanelFooter>
      </Panel>
      <ConfirmDialog
        open={asking}
        onOpenChange={setAsking}
        title="Discard your changes?"
        description={`What you changed in the team of ${member.name} has not been saved.`}
        confirmLabel="Discard"
        cancelLabel="Keep editing"
        onConfirm={onClose}
      />
    </>
  );
}
