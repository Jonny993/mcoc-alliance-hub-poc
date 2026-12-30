"use client";

import { ActionButton } from "@mcoc/ui/action-button";
import { Button } from "@mcoc/ui/button";
import { searchByName } from "@mcoc/ui/lib/champion-match";
import { ConfirmDialog } from "@mcoc/ui/confirm-dialog";
import { GlobalAvatar } from "@mcoc/ui/champion-avatar";
import { ChampionSearch } from "@mcoc/ui/champion-search";
import { ChampionRowHeader } from "@mcoc/ui/champion-row";
import { DEFENDERS_PER_MEMBER } from "@mcoc/db/schema";
import { Panel, PanelBody, PanelFooter, PanelHeader } from "@mcoc/ui/panel";
import { Save, Trash2, TriangleAlert } from "lucide-react";
import { useMemo, useState, useTransition } from "react";

import { NodeEffects } from "@/features/shared/node-effects";

import { placeDefender, removeDefender, type DefenseActionState } from "./actions";
import { GlobalMark } from "@mcoc/ui/global-mark";
import {
  hasGlobal,
  memberIsFull,
  pickableChampions,
  placedChampionIdsOf,
  placedPerMember,
} from "./rules";
import {
  championStats,
  type DefenderView,
  type DefenseMember,
  type GlobalView,
  type OwnedChampion,
} from "./types";

interface Owner {
  member: DefenseMember;
  entry: OwnedChampion;
  /** Already has five defenders (and not on this node): listed, never chosen. */
  full: boolean;
}

/** One line of the search: a player who owns the champion, under the champion's group. */
interface Result {
  champion: OwnedChampion;
  owner: Owner;
  /** Players who own the champion, full ones included. */
  total: number;
}

/** Champions listed at once in the search: each brings a line per owner. */
const MAX_CHAMPIONS = 8;

function outranks(a: OwnedChampion, b: OwnedChampion): boolean {
  return a.stars > b.stars || (a.stars === b.stars && a.rank > b.rank);
}

/**
 * Side panel of one node: search a champion among those the battlegroup's members can still defend
 * with, then choose which of the members who own it plays it, and save. Closing it with an unsaved choice asks before discarding it.
 */
export function NodeSheet({
  seasonId,
  battlegroup,
  node,
  members,
  defenders,
  canEdit,
  nodeEffects,
  defenseGlobal,
  globalIcon,
  onClose,
  onSaving,
}: {
  seasonId: number;
  battlegroup: number;
  node: number;
  members: readonly DefenseMember[];
  /** Defenders of this battlegroup. */
  defenders: readonly DefenderView[];
  canEdit: boolean;
  nodeEffects: readonly { title: string; effect: string }[];
  defenseGlobal: GlobalView | undefined;
  globalIcon: string;
  onClose: () => void;
  /** The map is being updated: true when a save starts, false if it failed. */
  onSaving?: (saving: boolean) => void;
}) {
  const current = defenders.find((defender) => defender.node === node);
  const counts = useMemo(() => placedPerMember(defenders), [defenders]);
  const [championId, setChampionId] = useState<number | undefined>(current?.championId);
  const [memberId, setMemberId] = useState<number | undefined>(current?.memberId);
  const [query, setQuery] = useState("");
  const [message, setMessage] = useState<string | undefined>();
  const [duplicate, setDuplicate] = useState<string | undefined>();
  const [discarding, setDiscarding] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [pending, startTransition] = useTransition();

  /**
   * Every champion any member of the battlegroup owns, once each (at the best rarity anyone owns
   * it), with all its owners: those with room first, then those who already have five defenders.
   * Each owner is ordered by rank, then ascension. A champion a member already has elsewhere on
   * defense is left out for that member.
   */
  const champions = useMemo(() => {
    const byChampion = new Map<number, { entry: OwnedChampion; owners: Owner[] }>();
    for (const m of members) {
      const full = memberIsFull(counts.get(m.id) ?? 0, current?.memberId === m.id);
      const own = pickableChampions(
        m.roster,
        placedChampionIdsOf(defenders, m.id, node),
        current?.memberId === m.id ? current.championId : undefined,
      );
      for (const entry of own) {
        const found = byChampion.get(entry.championId);
        if (!found)
          byChampion.set(entry.championId, { entry, owners: [{ member: m, entry, full }] });
        else {
          found.owners.push({ member: m, entry, full });
          if (outranks(entry, found.entry)) found.entry = entry;
        }
      }
    }
    for (const group of byChampion.values()) {
      group.owners.sort(
        (x, y) =>
          Number(x.full) - Number(y.full) ||
          y.entry.stars - x.entry.stars ||
          y.entry.rank - x.entry.rank ||
          y.entry.ascension - x.entry.ascension ||
          x.member.name.localeCompare(y.member.name, "en"),
      );
    }
    return [...byChampion.values()].sort(
      (x, y) =>
        y.entry.stars - x.entry.stars ||
        y.entry.rank - x.entry.rank ||
        x.entry.name.localeCompare(y.entry.name, "en"),
    );
  }, [members, counts, defenders, node, current]);
  // The list only shows once a search is typed, plus the champion already chosen.
  const searching = query.trim() !== "";
  const options = useMemo<Result[]>(
    () =>
      searching
        ? searchByName(champions, query, ({ entry }) => entry.name)
            // A short query matches hundreds of champions: show the best few, one group each.
            .slice(0, MAX_CHAMPIONS)
            .flatMap(({ entry, owners }) =>
              owners.map((owner) => ({ champion: entry, owner, total: owners.length })),
            )
        : [],
    [champions, query, searching],
  );
  const selected = champions.find(({ entry }) => entry.championId === championId);
  const owner = selected?.owners.find((o) => o.member.id === memberId && !o.full);
  const member = owner?.member;
  const choice = owner
    ? { championId: owner.entry.championId, stars: owner.entry.stars }
    : undefined;
  /** Champions of this battlegroup that sit on another node: picking one makes a duplicate. */
  const elsewhere = useMemo(
    () => new Map(defenders.filter((d) => d.node !== node).map((d) => [d.championId, d.node])),
    [defenders, node],
  );

  /** The global's icon, for the champions the defense global applies to. */
  const iconFor = (champion: Parameters<typeof hasGlobal>[0]) =>
    hasGlobal(champion, defenseGlobal) ? globalIcon : undefined;

  const changed =
    choice !== undefined &&
    (choice.championId !== current?.championId || memberId !== current?.memberId);

  const run = (
    action: (previous: DefenseActionState, formData: FormData) => Promise<DefenseActionState>,
    data: Record<string, string | number | boolean>,
    after?: () => void,
  ) => {
    const formData = new FormData();
    for (const [key, value] of Object.entries(data)) formData.set(key, String(value));
    onSaving?.(true);
    startTransition(async () => {
      const result = await action({ ok: false }, formData);
      if (!result.ok) onSaving?.(false);
      if (result.ok) {
        setMessage(undefined);
        (after ?? onClose)();
      } else if (result.needsConfirmation) {
        setDuplicate(result.message ?? "This champion is already on defense.");
      } else {
        setMessage(result.message);
      }
    });
  };

  const save = (confirmDuplicate: boolean) => {
    if (!member || !choice) return;
    run(placeDefender, {
      seasonId,
      battlegroup,
      node,
      memberId: member.id,
      championId: choice.championId,
      stars: choice.stars,
      confirmDuplicate,
    });
  };

  const requestClose = () => {
    if (changed && canEdit) setDiscarding(true);
    else onClose();
  };

  return (
    <>
      <Panel onClose={requestClose}>
        <PanelHeader title={`BG${battlegroup} · Node ${node}`} />
        <PanelBody>
          {current && (
            <section
              aria-label="Current defender"
              className="border-line bg-bg flex items-center gap-3 rounded-md border p-3"
            >
              <GlobalAvatar champion={current} globalIcon={iconFor(current)} className="size-12" />
              <div className="min-w-0 flex-1">
                <p className="text-body-strong truncate">{current.name}</p>
                <p className="text-small text-fg-muted truncate">
                  {current.memberName} · {current.stars}★ {championStats(current)}
                </p>
              </div>
              {canEdit && (
                <ActionButton
                  action="remove"
                  label="Remove"
                  size="sm"
                  onClick={() => setRemoving(true)}
                />
              )}
            </section>
          )}

          {!canEdit ? (
            !current && <p className="text-small text-fg-muted">No defender on this node yet.</p>
          ) : members.length === 0 ? (
            <p className="text-small text-fg-muted">
              This battlegroup has no members yet. Add them in Members.
            </p>
          ) : (
            <div className="flex shrink-0 flex-col gap-3">
              <ChampionSearch
                label="Search champion"
                placeholder="Search champion"
                listLabel="Champions"
                autoFocus={!current}
                query={query}
                onQueryChange={setQuery}
                results={options}
                resultKey={({ champion, owner }) => `${champion.championId}:${owner.member.id}`}
                isDisabled={({ owner }) => owner.full}
                groupHeader={({ champion, total }, previous) => {
                  if (previous?.champion.championId === champion.championId) return undefined;
                  const duplicateNode = elsewhere.get(champion.championId);
                  const icon = iconFor(champion);
                  return (
                    <ChampionRowHeader
                      champion={champion}
                      globalIcon={icon}
                      danger={duplicateNode !== undefined}
                      note={
                        <>
                          {icon !== undefined && (
                            <span className="text-accent-ink text-caption flex items-center gap-1">
                              <GlobalMark src={icon} className="size-4" /> Gets the global
                            </span>
                          )}
                          {duplicateNode !== undefined && (
                            <span className="text-danger text-caption block">
                              Duplicate: on node {duplicateNode}
                            </span>
                          )}
                        </>
                      }
                      trailing={`${total} ${total === 1 ? "player" : "players"}`}
                    />
                  );
                }}
                row={({ champion, owner }) => ({
                  // The player's name; the portrait is already on the header above.
                  champion: { ...owner.entry, name: owner.member.name },
                  hideAvatar: true,
                  detail: `${owner.entry.stars}★ ${championStats(owner.entry)}`,
                  trailing: `${counts.get(owner.member.id) ?? 0}/${DEFENDERS_PER_MEMBER} placed`,
                  danger: elsewhere.has(champion.championId),
                })}
                onPick={({ champion, owner }) => {
                  setChampionId(champion.championId);
                  setMemberId(owner.member.id);
                }}
                empty={
                  champions.length === 0
                    ? "No member of this battlegroup has a champion left to place."
                    : `No champion matches “${query}”.`
                }
                idle={
                  selected && (
                    <p className="text-small text-fg-muted">
                      Selected: <span className="text-fg font-semibold">{selected.entry.name}</span>
                      {member && <> · {member.name}</>}
                    </p>
                  )
                }
              />
            </div>
          )}

          <NodeEffects
            node={node}
            effects={nodeEffects}
            global={defenseGlobal}
            icon={globalIcon}
            applies={
              owner
                ? hasGlobal(owner.entry, defenseGlobal)
                : current
                  ? hasGlobal(current, defenseGlobal)
                  : false
            }
          />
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
          {canEdit ? (
            <Button
              variant="primary"
              className="flex-1"
              loading={pending}
              disabled={!changed}
              onClick={() => save(false)}
            >
              <Save aria-hidden /> Save placement
            </Button>
          ) : (
            <p className="text-small text-fg-muted">Only officers can change the defense.</p>
          )}
        </PanelFooter>
      </Panel>

      <ConfirmDialog
        open={discarding}
        onOpenChange={setDiscarding}
        title="Discard this choice?"
        description="You picked a champion but did not save it."
        confirmLabel="Discard"
        cancelLabel="Keep editing"
        onConfirm={onClose}
      />
      <ConfirmDialog
        open={duplicate !== undefined}
        onOpenChange={(open) => !open && setDuplicate(undefined)}
        title="Save a duplicate?"
        description={duplicate}
        confirmLabel="Save anyway"
        pending={pending}
        onConfirm={() => save(true)}
      />
      <ConfirmDialog
        open={removing}
        onOpenChange={setRemoving}
        title="Remove this defender?"
        description={`${current?.name} (${current?.memberName}) will be removed from node ${node}.`}
        confirmLabel={
          <>
            <Trash2 aria-hidden /> Remove
          </>
        }
        pending={pending}
        onConfirm={() => run(removeDefender, { seasonId, battlegroup, node })}
      />
    </>
  );
}
