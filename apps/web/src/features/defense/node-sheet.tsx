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
import { Search, Trash2, TriangleAlert } from "lucide-react";
import { useMemo, useState, useTransition } from "react";

import { placeDefender, removeDefender, type DefenseActionState } from "./actions";
import { ChampionAvatar } from "@mcoc/ui/champion-avatar";
import { GlobalMark } from "./global-mark";
import {
  hasGlobal,
  memberIsFull,
  pickableChampions,
  placedChampionIdsOf,
  placedPerMember,
} from "./rules";
import type { DefenderView, DefenseMember, GlobalView } from "./types";

/** The effects a node has, and those the season's global adds to a defender that carries its tag. */
function Effects({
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
  return (
    <section aria-label={`Effects of node ${node}`} className="flex flex-col gap-2">
      <h3 className="text-caption text-fg-muted font-semibold tracking-[0.08em] uppercase">
        Node effects
      </h3>
      {effects.length === 0 ? (
        <p className="text-small text-fg-muted">No effects entered for this node.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {effects.map((effect) => (
            <li key={effect.title} className="text-small">
              <p className="font-semibold">{effect.title}</p>
              <p className="text-fg-muted">{effect.effect}</p>
            </li>
          ))}
        </ul>
      )}
      {global && applies && (
        <div
          data-global-effects
          className="border-accent-ink/50 bg-accent-soft flex flex-col gap-1 rounded-md border p-3"
        >
          <p className="text-small flex items-center gap-2 font-semibold">
            <GlobalMark src={icon} className="size-5" /> Global: {global.name}
          </p>
          {global.lines.map((line) => (
            <p key={line} className="text-small text-fg-muted">
              {line}
            </p>
          ))}
        </div>
      )}
    </section>
  );
}

const select =
  "border-line bg-bg text-small text-fg focus:border-accent-ink h-10 w-full min-w-0 rounded-md border px-3 outline-none disabled:opacity-45";

/**
 * Side panel of one node: choose the member, then one of the champions they can still defend with,
 * and save. Closing it with an unsaved choice asks before discarding it.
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
}) {
  const current = defenders.find((defender) => defender.node === node);
  const counts = useMemo(() => placedPerMember(defenders), [defenders]);
  // Start on the member who holds the node, else on the first one who still has a free slot.
  const [memberId, setMemberId] = useState<number | undefined>(
    current?.memberId ??
      (members.find((m) => !memberIsFull(counts.get(m.id) ?? 0, false)) ?? members[0])?.id,
  );
  const [choice, setChoice] = useState<{ championId: number; stars: number } | undefined>(
    current ? { championId: current.championId, stars: current.stars } : undefined,
  );
  const [query, setQuery] = useState("");
  const [message, setMessage] = useState<string | undefined>();
  const [confirm, setConfirm] = useState<{ message: string } | { discard: true } | undefined>();
  const [removing, setRemoving] = useState(false);
  const [pending, startTransition] = useTransition();

  const member = members.find((m) => m.id === memberId);
  const options = useMemo(
    () =>
      member
        ? pickableChampions(
            member.roster,
            placedChampionIdsOf(defenders, member.id, node),
            current?.memberId === member.id ? current.championId : undefined,
          ).filter((entry) => query.trim() === "" || matchesName(entry.name, query))
        : [],
    [member, defenders, node, current, query],
  );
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
    startTransition(async () => {
      const result = await action({ ok: false }, formData);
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
        <SheetContent side="right" className="w-[min(100vw,440px)] overflow-y-auto">
          <SheetTitle>
            BG{battlegroup} · Node {node}
          </SheetTitle>

          {current && (
            <section
              aria-label="Current defender"
              className="border-line bg-bg flex items-center gap-3 rounded-md border p-3"
            >
              <ChampionAvatar {...current} className="size-12" />
              <div className="min-w-0 flex-1">
                <p className="text-body-strong truncate">{current.name}</p>
                <p className="text-small text-fg-muted truncate">
                  {current.memberName} · {current.stars}★
                </p>
              </div>
              {canEdit && (
                <Button variant="danger" size="sm" onClick={() => setRemoving(true)}>
                  <Trash2 aria-hidden /> Remove
                </Button>
              )}
            </section>
          )}

          <Effects
            node={node}
            effects={nodeEffects}
            global={defenseGlobal}
            icon={globalIcon}
            applies={
              choice && member
                ? hasGlobal(
                    member.roster.find(
                      (entry) =>
                        entry.championId === choice.championId && entry.stars === choice.stars,
                    )?.tags ?? [],
                    defenseGlobal,
                  )
                : current
                  ? hasGlobal(current.tags, defenseGlobal)
                  : false
            }
          />

          {members.length === 0 ? (
            <p className="text-small text-fg-muted">
              This battlegroup has no members yet. Add them in Admin.
            </p>
          ) : (
            <fieldset disabled={!canEdit} className="flex min-h-0 flex-col gap-3">
              <label className="text-small text-fg-muted flex flex-col gap-1">
                Player
                <select
                  className={select}
                  value={memberId}
                  onChange={(event) => {
                    setMemberId(Number(event.target.value));
                    setChoice(undefined);
                  }}
                >
                  {members.map((m) => {
                    const full = memberIsFull(counts.get(m.id) ?? 0, current?.memberId === m.id);
                    return (
                      <option key={m.id} value={m.id} disabled={full}>
                        {m.name} · {counts.get(m.id) ?? 0}/5{full ? " (full)" : ""}
                      </option>
                    );
                  })}
                </select>
              </label>

              <div className="relative">
                <Search
                  aria-hidden
                  className="text-fg-muted pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
                />
                <input
                  type="search"
                  aria-label="Search champion"
                  placeholder="Search champion"
                  autoComplete="off"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  className="border-line bg-bg text-small text-fg focus:border-accent-ink h-10 w-full rounded-md border pr-3 pl-9 outline-none"
                />
              </div>

              <ul aria-label="Champions" className="flex max-h-[42dvh] flex-col overflow-y-auto">
                {options.map((entry) => {
                  const selected = choice?.championId === entry.championId;
                  const duplicateNode = elsewhere.get(entry.championId);
                  return (
                    <li key={entry.championId}>
                      <button
                        type="button"
                        aria-pressed={selected}
                        onClick={() =>
                          setChoice({ championId: entry.championId, stars: entry.stars })
                        }
                        className="hover:bg-surface-2 aria-pressed:bg-accent-soft text-small flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-md px-2 text-left"
                      >
                        <ChampionAvatar
                          {...entry}
                          className="size-9"
                          danger={duplicateNode !== undefined}
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate">{entry.name}</span>
                          {hasGlobal(entry.tags, defenseGlobal) && (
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
                        <span className="text-caption text-fg-muted shrink-0">
                          {entry.stars}★ R{entry.rank}
                        </span>
                      </button>
                    </li>
                  );
                })}
                {member && options.length === 0 && (
                  <li className="text-small text-fg-muted px-2 py-2">
                    {query.trim() !== ""
                      ? `No champion matches “${query}”.`
                      : `${member.name} has no other champion to place. Add some in their roster.`}
                  </li>
                )}
              </ul>
            </fieldset>
          )}

          {message && (
            <p role="alert" className="text-small text-danger flex items-start gap-2">
              <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" /> {message}
            </p>
          )}

          {canEdit ? (
            <Button
              variant="primary"
              disabled={!choice || !member || pending}
              onClick={() => save(false)}
            >
              Save placement
            </Button>
          ) : (
            <p className="text-small text-fg-muted">
              The defense is read-only here until accounts arrive.
            </p>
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
                    disabled={pending}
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
                disabled={pending}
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
