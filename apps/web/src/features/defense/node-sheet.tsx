"use client";

import { Button } from "@mcoc/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@mcoc/ui/dialog";
import { matchesName } from "@mcoc/ui/champion-picker";
import { Sheet, SheetContent, SheetTitle } from "@mcoc/ui/sheet";
import { Trash2, TriangleAlert } from "lucide-react";
import { useMemo, useState, useTransition } from "react";

import { placeDefender, removeDefender, type DefenseActionState } from "./actions";
import { ChampionAvatar } from "@mcoc/ui/champion-avatar";
import { NativeSelect, SearchField } from "@mcoc/ui/input";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@mcoc/ui/accordion";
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
}

/** The effects a node has, and those the season's global adds to a defender that carries its tag. */
export function Effects({
  node,
  effects,
  global,
  applies,
  icon,
}: {
  node: number;
  icon: string;
  effects: readonly { title: string; effect: string }[];
  global: GlobalView | undefined;
  applies: boolean;
}) {
  /** The node's own effects plus the global's card when it applies. */
  const count = effects.length + (global && applies ? 1 : 0);
  return (
    <section aria-label={`Effects of node ${node}`} className="flex flex-col gap-2">
      <h3 className="text-caption text-fg-muted font-semibold tracking-[0.08em] uppercase">
        Node effects
        {count > 0 && <span className="text-fg ml-1 tabular-nums">({count})</span>}
      </h3>
      {effects.length === 0 && !(global && applies) ? (
        <p className="text-small text-fg-muted">No effects entered for this node.</p>
      ) : (
        <Accordion type="multiple" className="flex flex-col gap-2">
          {effects.map((effect) => (
            <AccordionItem key={effect.title} value={effect.title}>
              <AccordionTrigger>{effect.title}</AccordionTrigger>
              <AccordionContent>{effect.effect}</AccordionContent>
            </AccordionItem>
          ))}
          {global && applies && (
            <AccordionItem
              value="global"
              data-global-effects
              className="border-accent-ink/50 bg-accent-soft"
            >
              <AccordionTrigger>
                <span className="flex items-center gap-2">
                  <GlobalMark src={icon} className="size-5" /> Global: {global.name}
                </span>
              </AccordionTrigger>
              <AccordionContent className="flex flex-col gap-1">
                {global.lines.map((line) => (
                  <p key={line}>{line}</p>
                ))}
              </AccordionContent>
            </AccordionItem>
          )}
        </Accordion>
      )}
    </section>
  );
}

/** The champion's portrait, with the global's icon on its corner when the global applies to it. */
export function GlobalAvatar({
  champion,
  isGlobal,
  icon,
  size,
  danger,
}: {
  champion: Parameters<typeof ChampionAvatar>[0];
  isGlobal: boolean;
  icon: string;
  size: string;
  danger?: boolean;
}) {
  return (
    <span className="relative shrink-0">
      <ChampionAvatar {...champion} danger={danger ?? false} className={size} />
      {isGlobal && (
        <GlobalMark src={icon} data-global className="absolute -bottom-1 -left-1 size-4" />
      )}
    </span>
  );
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
  const [confirm, setConfirm] = useState<{ message: string } | { discard: true } | undefined>();
  const [removing, setRemoving] = useState(false);
  const [pending, startTransition] = useTransition();

  /**
   * Every champion any member of the battlegroup could take on this node, once each (at the best
   * rarity anyone owns it), with the members who could play it. Members who already have five
   * defenders (and do not hold this node) and champions a member already has elsewhere are left out.
   */
  const champions = useMemo(() => {
    const byChampion = new Map<number, { entry: OwnedChampion; owners: Owner[] }>();
    for (const m of members) {
      if (memberIsFull(counts.get(m.id) ?? 0, current?.memberId === m.id)) continue;
      const own = pickableChampions(
        m.roster,
        placedChampionIdsOf(defenders, m.id, node),
        current?.memberId === m.id ? current.championId : undefined,
      );
      for (const entry of own) {
        const found = byChampion.get(entry.championId);
        if (!found) byChampion.set(entry.championId, { entry, owners: [{ member: m, entry }] });
        else {
          found.owners.push({ member: m, entry });
          if (
            entry.stars > found.entry.stars ||
            (entry.stars === found.entry.stars && entry.rank > found.entry.rank)
          )
            found.entry = entry;
        }
      }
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
  const options = useMemo(
    () => (searching ? champions.filter(({ entry }) => matchesName(entry.name, query)) : []),
    [champions, query, searching],
  );
  const selected = champions.find(({ entry }) => entry.championId === championId);
  const owner = selected?.owners.find((o) => o.member.id === memberId);
  const member = owner?.member;
  const choice = owner
    ? { championId: owner.entry.championId, stars: owner.entry.stars }
    : undefined;
  /** Champions of this battlegroup that sit on another node: picking one makes a duplicate. */
  const elsewhere = useMemo(
    () => new Map(defenders.filter((d) => d.node !== node).map((d) => [d.championId, d.node])),
    [defenders, node],
  );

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
        setConfirm({ message: result.message ?? "This champion is already on defense." });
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
    if (changed && canEdit) setConfirm({ discard: true });
    else onClose();
  };

  return (
    <>
      <Sheet open onOpenChange={(open) => !open && requestClose()}>
        <SheetContent
          side="right"
          className="w-[min(100vw,440px)] overflow-y-auto"
          onOpenAutoFocus={(event) => {
            // The search is the first thing to do on a node: open with it ready to type. Wait for
            // the slide-in to finish and do not let the browser scroll: on iPhone, focusing while
            // the panel moves makes it jump and hide the field behind the keyboard.
            const field = document.getElementById("defense-node-search");
            const panel = event.currentTarget as HTMLElement;
            if (field) {
              event.preventDefault();
              window.setTimeout(() => {
                field.focus({ preventScroll: true });
                panel.scrollTop = 0;
              }, 320);
            }
          }}
        >
          <SheetTitle>
            BG{battlegroup} · Node {node}
          </SheetTitle>

          {current && (
            <section
              aria-label="Current defender"
              className="border-line bg-bg flex items-center gap-3 rounded-md border p-3"
            >
              <GlobalAvatar
                champion={current}
                isGlobal={hasGlobal(current, defenseGlobal)}
                icon={globalIcon}
                size="size-12"
              />
              <div className="min-w-0 flex-1">
                <p className="text-body-strong truncate">{current.name}</p>
                <p className="text-small text-fg-muted truncate">
                  {current.memberName} · {current.stars}★ {championStats(current)}
                </p>
              </div>
              {canEdit && (
                <Button variant="danger" size="sm" onClick={() => setRemoving(true)}>
                  <Trash2 aria-hidden /> Remove
                </Button>
              )}
            </section>
          )}

          {members.length === 0 ? (
            <p className="text-small text-fg-muted">
              This battlegroup has no members yet. Add them in Members.
            </p>
          ) : (
            <fieldset disabled={!canEdit} className="flex shrink-0 flex-col gap-3">
              <SearchField
                id="defense-node-search"
                aria-label="Search champion"
                placeholder="Search champion"
                autoComplete="off"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />

              {selected && !searching && (
                <p className="text-small text-fg-muted">
                  Selected: <span className="text-fg font-semibold">{selected.entry.name}</span>
                </p>
              )}

              {searching && (
                <ul aria-label="Champions" className="flex max-h-[34dvh] flex-col overflow-y-auto">
                  {options.map(({ entry, owners }) => {
                    const isSelected = championId === entry.championId;
                    const duplicateNode = elsewhere.get(entry.championId);
                    return (
                      <li key={entry.championId}>
                        <button
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() => {
                            setChampionId(entry.championId);
                            // The list closes on a pick, as in the attack: the choice stays below.
                            setQuery("");
                            // Auto-select only when one player can place it (or it is the node's own
                            // champion); with several owners the player stays to be chosen.
                            setMemberId(
                              owners.length === 1
                                ? owners[0]!.member.id
                                : entry.championId === current?.championId
                                  ? current.memberId
                                  : undefined,
                            );
                          }}
                          className="hover:bg-surface-2 aria-pressed:bg-accent-soft text-small flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-md px-2 text-left"
                        >
                          <GlobalAvatar
                            champion={entry}
                            isGlobal={hasGlobal(entry, defenseGlobal)}
                            icon={globalIcon}
                            size="size-9"
                            danger={duplicateNode !== undefined}
                          />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate">{entry.name}</span>
                            {hasGlobal(entry, defenseGlobal) && (
                              <span className="text-accent-ink text-caption flex items-center gap-1">
                                <GlobalMark src={globalIcon} className="size-4" /> Gets the global
                              </span>
                            )}
                            {duplicateNode !== undefined && (
                              <span className="text-danger text-caption block">
                                Duplicate: already on node {duplicateNode}
                              </span>
                            )}
                          </span>
                          <span className="text-caption text-fg-muted shrink-0 text-right">
                            {entry.stars}★ {championStats(entry)}
                            <span className="block">
                              {owners.length} {owners.length === 1 ? "player" : "players"}
                            </span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                  {searching && options.length === 0 && (
                    <li className="text-small text-fg-muted px-2 py-2">
                      {champions.length === 0
                        ? "No member of this battlegroup has a champion left to place."
                        : `No champion matches “${query}”.`}
                    </li>
                  )}
                </ul>
              )}

              {selected && (
                <label className="text-small text-fg-muted flex flex-col gap-1">
                  Player for {selected.entry.name}
                  <NativeSelect
                    value={memberId ?? ""}
                    onChange={(event) => setMemberId(Number(event.target.value))}
                  >
                    {memberId === undefined && (
                      <option value="" disabled>
                        Choose a player
                      </option>
                    )}
                    {selected.owners.map(({ member: m, entry }) => (
                      <option key={m.id} value={m.id}>
                        {m.name} · {entry.stars}★ {championStats(entry)} · {counts.get(m.id) ?? 0}/5
                      </option>
                    ))}
                  </NativeSelect>
                </label>
              )}
            </fieldset>
          )}

          <Effects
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

          {message && (
            <p role="alert" className="text-small text-danger flex items-start gap-2">
              <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" /> {message}
            </p>
          )}

          {canEdit ? (
            <Button
              variant="primary"
              loading={pending}
              disabled={!choice || !member}
              onClick={() => save(false)}
            >
              Save placement
            </Button>
          ) : (
            <p className="text-small text-fg-muted">Only officers can change the defense.</p>
          )}
        </SheetContent>
      </Sheet>

      <Dialog open={confirm !== undefined} onOpenChange={(open) => !open && setConfirm(undefined)}>
        <DialogContent className="md:w-[min(92vw,440px)]">
          <div className="flex flex-col gap-4 p-5">
            {confirm && "discard" in confirm ? (
              <>
                <DialogTitle>Discard this choice?</DialogTitle>
                <DialogDescription>You picked a champion but did not save it.</DialogDescription>
                <div className="flex gap-2">
                  <Button
                    variant="danger"
                    onClick={() => {
                      setConfirm(undefined);
                      onClose();
                    }}
                  >
                    Discard
                  </Button>
                  <DialogClose asChild>
                    <Button>Keep editing</Button>
                  </DialogClose>
                </div>
              </>
            ) : (
              <>
                <DialogTitle className="text-danger">Save a duplicate?</DialogTitle>
                <DialogDescription>{confirm?.message}</DialogDescription>
                <div className="flex gap-2">
                  <Button
                    variant="danger"
                    loading={pending}
                    onClick={() => {
                      setConfirm(undefined);
                      save(true);
                    }}
                  >
                    Save anyway
                  </Button>
                  <DialogClose asChild>
                    <Button>Cancel</Button>
                  </DialogClose>
                </div>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={removing} onOpenChange={setRemoving}>
        <DialogContent className="md:w-[min(92vw,440px)]">
          <div className="flex flex-col gap-4 p-5">
            <DialogTitle>Remove this defender?</DialogTitle>
            <DialogDescription>
              {current?.name} ({current?.memberName}) will be removed from node {node}.
            </DialogDescription>
            <div className="flex gap-2">
              <Button
                variant="danger"
                loading={pending}
                onClick={() => {
                  setRemoving(false);
                  run(removeDefender, { seasonId, battlegroup, node });
                }}
              >
                <Trash2 aria-hidden /> Remove
              </Button>
              <DialogClose asChild>
                <Button>Cancel</Button>
              </DialogClose>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
