"use client";

import { Button } from "@mcoc/ui/button";
import { cn } from "@mcoc/ui/lib/cn";

import { actionButtonClass } from "@/features/shared/action-link";
import { ChampionAvatar } from "@mcoc/ui/champion-avatar";
import { matchesName } from "@mcoc/ui/champion-picker";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@mcoc/ui/dialog";
import { GlobalMark } from "@mcoc/ui/global-mark";
import { Input, NativeSelect, SearchField, Textarea } from "@mcoc/ui/input";
import { Sheet, SheetContent, SheetTitle } from "@mcoc/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@mcoc/ui/tabs";
import { ExternalLink, Minus, Plus, Trash2, TriangleAlert, X } from "lucide-react";
import { useMemo, useState, useTransition } from "react";

import type { DefenseActionState } from "@/features/defense/actions";
import { Effects, GlobalAvatar } from "@/features/defense/node-sheet";
import { hasGlobal } from "@/features/defense/rules";
import { useResultKeys } from "@/lib/use-result-keys";
import {
  championStats,
  type DefenseMember,
  type GlobalView,
  type OwnedChampion,
} from "@/features/defense/types";

import { clearWarNode, saveWarNode } from "./actions";
import { DeathMarks } from "./death-marks";
import {
  attackerOptions,
  BONUSES_PER_NODE,
  bonusesLeft,
  broughtChampionIds,
  canReach,
  routeConflicts,
  teamFirst,
  totalDeaths,
} from "./rules";
import type { ChampionLite, CleanCounter, WarNodeView, WarTeams } from "./types";

interface Owner {
  member: DefenseMember;
  entry: OwnedChampion;
}

const MAX_RESULTS = 30;

/**
 * Side panel of one node: the opposing defender (search the catalog), the attacker we plan (search
 * a champion, then pick which member who owns it brings it) and the notes for whoever attacks.
 * Closing it with unsaved input asks before discarding it.
 */
export function WarNodeSheet({
  warId,
  battlegroup,
  node,
  nodes,
  teams,
  cleanCounters,
  members,
  champions,
  onDefense,
  banned,
  immune,
  limit,
  canEdit,
  nodeEffects,
  defenseGlobal,
  attackGlobal,
  globalIcon,
  onClose,
  onSaving,
  onSaved,
}: {
  warId: number;
  battlegroup: number;
  node: number;
  /** Every node of this battlegroup that holds something. */
  nodes: readonly WarNodeView[];
  teams: WarTeams;
  /** Counters that did not die in earlier wars, for any node and defender. */
  cleanCounters: readonly CleanCounter[];
  members: readonly DefenseMember[];
  champions: readonly ChampionLite[];
  /** Champions each member has on the season's defense. */
  onDefense: Readonly<Record<number, readonly number[]>>;
  banned: ReadonlySet<number>;
  immune: ReadonlySet<number>;
  limit: number;
  canEdit: boolean;
  nodeEffects: readonly { title: string; effect: string }[];
  defenseGlobal: GlobalView | undefined;
  attackGlobal: GlobalView | undefined;
  globalIcon: string;
  onClose: () => void;
  /** The map is being updated: true when a save starts, false if it failed. */
  onSaving?: (saving: boolean) => void;
  /** Called after a save, with the player now attacking the node (undefined: nobody chosen). */
  onSaved?: (memberId: number | undefined) => void;
}) {
  const current = nodes.find((n) => n.node === node);
  const [defenderId, setDefenderId] = useState<number | undefined>(current?.defender?.id);
  const [defenderQuery, setDefenderQuery] = useState("");
  const [championId, setChampionId] = useState<number | undefined>(current?.attacker?.champion.id);
  const [memberId, setMemberId] = useState<number | undefined>(
    current?.attacker?.memberId ?? undefined,
  );
  const [attackerQuery, setAttackerQuery] = useState("");
  const [strategy, setStrategy] = useState(current?.strategy ?? "");
  const [videoUrl, setVideoUrl] = useState(current?.videoUrl ?? "");
  const [deaths, setDeaths] = useState<ReadonlyMap<number, number>>(
    () => new Map(current?.deaths.map((entry) => [entry.championId, entry.deaths])),
  );
  const [message, setMessage] = useState<string | undefined>();
  const [asking, setAsking] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [pending, startTransition] = useTransition();

  const defender = champions.find((c) => c.id === defenderId);
  const defenderMatches = useMemo(
    () =>
      defenderQuery.trim() === ""
        ? []
        : champions.filter((c) => matchesName(c.name, defenderQuery)).slice(0, MAX_RESULTS),
    [champions, defenderQuery],
  );

  /**
   * Every champion any member of the battlegroup could attack this node with, once each (at the best
   * rarity anyone owns it), with the members who could bring it.
   */
  const candidates = useMemo(() => {
    const byChampion = new Map<number, { entry: OwnedChampion; owners: Owner[] }>();
    for (const m of members) {
      const own = attackerOptions({
        roster: m.roster,
        onDefense: new Set(onDefense[m.id] ?? []),
        banned,
        immune,
        brought: broughtChampionIds(nodes, m.id, node, teams),
        limit,
        ...(current?.attacker?.memberId === m.id
          ? { keepChampionId: current.attacker.champion.id }
          : {}),
      });
      for (const entry of own) {
        const found = byChampion.get(entry.championId);
        if (!found) byChampion.set(entry.championId, { entry, owners: [{ member: m, entry }] });
        else {
          found.owners.push({ member: m, entry });
          if (
            entry.stars > found.entry.stars ||
            (entry.stars === found.entry.stars && entry.rank > found.entry.rank)
          ) {
            found.entry = entry;
          }
        }
      }
    }
    return [...byChampion.values()].sort(
      (x, y) =>
        y.entry.stars - x.entry.stars ||
        y.entry.rank - x.entry.rank ||
        x.entry.name.localeCompare(y.entry.name, "en"),
    );
  }, [members, onDefense, banned, immune, nodes, teams, node, limit, current]);
  const searching = attackerQuery.trim() !== "";
  const attackerMatches = useMemo(
    () =>
      searching ? candidates.filter(({ entry }) => matchesName(entry.name, attackerQuery)) : [],
    [candidates, attackerQuery, searching],
  );
  const defenderKeys = useResultKeys(
    defenderMatches,
    (champion) => {
      setDefenderId(champion.id);
      setDefenderQuery("");
    },
    "war-defender-option",
  );
  const attackerKeys = useResultKeys(
    attackerMatches,
    ({ entry }) => {
      setChampionId(entry.championId);
      setMemberId(undefined);
      setAttackerQuery("");
    },
    "war-attacker-option",
  );
  const selected = candidates.find(({ entry }) => entry.championId === championId);
  const owner = selected?.owners.find((o) => o.member.id === memberId);
  /** Who can be picked for this node: not those whose other fights rule it out. */
  const reachable = (owners: readonly Owner[]) =>
    owners.filter(
      (o) => o.member.id === current?.attacker?.memberId || canReach(nodes, o.member.id, node),
    );
  /** The counter as saved, for when nobody can bring it any more (it still has to be visible). */
  const saved = current?.attacker?.champion.id === championId ? current?.attacker : undefined;
  const shownChampion = selected?.entry ?? saved?.champion;
  const attackerStars = owner?.entry.stars ?? selected?.entry.stars ?? saved?.stars ?? undefined;

  /** The route of the chosen member with this node in it: does it still only go up? */
  const conflict = owner
    ? routeConflicts([
        ...nodes
          .filter((n) => n.attacker?.memberId === owner.member.id && n.node !== node)
          .map((n) => n.node),
        node,
      ]).has(node)
    : false;

  const deathList = [...deaths]
    .filter(([, count]) => count > 0)
    .map(([id, count]) => ({ championId: id, deaths: count }));
  const deathCount = totalDeaths(deathList);
  const deathsChanged =
    deathList.length !== (current?.deaths.length ?? 0) ||
    (current?.deaths ?? []).some((entry) => deaths.get(entry.championId) !== entry.deaths);
  const addDeaths = (id: number, step: number) =>
    setDeaths((now) => new Map(now).set(id, Math.max(0, (now.get(id) ?? 0) + step)));

  /**
   * Who can have died here: the champion on this node, the others its player brings in this war, and
   * whoever already has a death recorded.
   */
  const playerId = owner?.member.id ?? (saved ? saved.memberId : undefined);
  const fighters = [
    ...new Set([
      ...(championId === undefined ? [] : [championId]),
      ...(playerId == null ? [] : broughtChampionIds(nodes, playerId, node, teams)),
      ...(current?.deaths.map((entry) => entry.championId) ?? []),
    ]),
  ].flatMap((id) => champions.find((c) => c.id === id) ?? []);

  /** Clean counters for the defender on screen that somebody can still bring. */
  const suggestions = cleanCounters
    .filter((c) => c.node === node && c.defenderId === defenderId)
    .flatMap((counter) => {
      const candidate = candidates.find(({ entry }) => entry.championId === counter.championId);
      return candidate ? [{ counter, ...candidate }] : [];
    });

  const attackerChanged =
    (owner?.member.id ?? undefined) !== (current?.attacker?.memberId ?? undefined) ||
    championId !== current?.attacker?.champion.id;
  const changed =
    defenderId !== current?.defender?.id ||
    attackerChanged ||
    deathsChanged ||
    strategy !== (current?.strategy ?? "") ||
    videoUrl !== (current?.videoUrl ?? "");

  const run = (
    action: (previous: DefenseActionState, formData: FormData) => Promise<DefenseActionState>,
    data: Record<string, string | number | undefined>,
    onDone?: () => void,
  ) => {
    const formData = new FormData();
    for (const [key, value] of Object.entries(data)) {
      if (value !== undefined) formData.set(key, String(value));
    }
    onSaving?.(true);
    startTransition(async () => {
      const result = await action({ ok: false }, formData);
      if (result.ok) {
        onDone?.();
        onClose();
      } else {
        onSaving?.(false);
        setMessage(result.message);
      }
    });
  };

  const save = () =>
    run(
      saveWarNode,
      {
        warId,
        battlegroup,
        node,
        defenderChampionId: defenderId,
        attackerMemberId: owner?.member.id,
        attackerChampionId: championId,
        attackerStars,
        strategy,
        videoUrl,
        deaths: deathsChanged ? JSON.stringify(deathList) : undefined,
      },
      () => onSaved?.(owner?.member.id),
    );

  const requestClose = () => (changed && canEdit ? setAsking(true) : onClose());
  const attackerHasGlobal = shownChampion
    ? hasGlobal(
        "championId" in shownChampion
          ? shownChampion
          : { championId: shownChampion.id, tags: shownChampion.tags },
        attackGlobal,
      )
    : false;
  const defenderHasGlobal = defender
    ? hasGlobal({ championId: defender.id, tags: defender.tags }, defenseGlobal)
    : false;

  return (
    <>
      <Sheet open onOpenChange={(open) => !open && requestClose()}>
        <SheetContent side="right" className="w-[min(100vw,460px)] overflow-y-auto">
          <SheetTitle>
            BG{battlegroup} · Node {node}
          </SheetTitle>

          <section
            aria-label="Defender and attacker"
            className="border-line bg-bg grid grid-cols-2 gap-2 rounded-md border p-3 text-center"
          >
            <div className="flex flex-col items-center gap-1">
              <span className="text-caption text-danger font-semibold tracking-[0.08em] uppercase">
                Defender
              </span>
              {defender ? (
                <>
                  <GlobalAvatar
                    champion={defender}
                    isGlobal={defenderHasGlobal}
                    icon={globalIcon}
                    size="size-14"
                  />
                  <span className="text-small font-semibold">{defender.name}</span>
                  <span className="text-caption text-fg-muted min-h-8">Opposing defender</span>
                  {canEdit && (
                    <Button
                      size="sm"
                      onClick={() => {
                        setDefenderId(undefined);
                        setDefenderQuery("");
                      }}
                    >
                      <X aria-hidden /> Remove
                    </Button>
                  )}
                </>
              ) : (
                <span className="text-small text-fg-muted">Not set</span>
              )}
            </div>
            <div className="flex flex-col items-center gap-1">
              <span className="text-caption text-class-science font-semibold tracking-[0.08em] uppercase">
                Attacker
              </span>
              {shownChampion ? (
                <>
                  <GlobalAvatar
                    champion={shownChampion}
                    isGlobal={attackerHasGlobal}
                    icon={globalIcon}
                    size="size-14"
                    danger={conflict}
                  />
                  <span className="text-small font-semibold">{shownChampion.name}</span>
                  <span className="text-caption text-fg-muted min-h-8">
                    {owner
                      ? `${owner.member.name} · ${owner.entry.stars}★ ${championStats(owner.entry)}`
                      : "No player yet"}
                  </span>
                  {canEdit && (
                    <Button
                      size="sm"
                      onClick={() => {
                        setChampionId(undefined);
                        setMemberId(undefined);
                        setAttackerQuery("");
                      }}
                    >
                      <X aria-hidden /> Remove
                    </Button>
                  )}
                </>
              ) : (
                <span className="text-small text-fg-muted">Not set</span>
              )}
            </div>
          </section>

          {conflict && (
            <p role="alert" className="text-small text-danger flex items-start gap-2">
              <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
              {owner?.member.name} cannot reach this node from their other fights: a player only
              moves up, with one node per island and per row of the paths.
            </p>
          )}

          {canEdit && !defender && (
            <fieldset className="flex shrink-0 flex-col gap-2">
              <SearchField
                aria-label="Search opposing defender"
                placeholder="Search the opposing defender"
                autoComplete="off"
                value={defenderQuery}
                {...defenderKeys.fieldProps}
                aria-controls="war-defender-results"
                onKeyDown={defenderKeys.onKeyDown}
                onChange={(event) => setDefenderQuery(event.target.value)}
              />
              {defenderMatches.length > 0 && (
                <ul
                  id="war-defender-results"
                  role="listbox"
                  aria-label="Opposing defenders"
                  className="flex max-h-[28dvh] flex-col overflow-y-auto"
                >
                  {defenderMatches.map((champion, index) => (
                    <li key={champion.id} role="presentation">
                      <button
                        type="button"
                        role="option"
                        id={defenderKeys.optionId(index)}
                        aria-selected={index === defenderKeys.active}
                        tabIndex={-1}
                        onClick={() => {
                          setDefenderId(champion.id);
                          setDefenderQuery("");
                        }}
                        className="hover:bg-surface-2 aria-selected:bg-surface-2 text-small flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-md px-2 text-left"
                      >
                        <ChampionAvatar {...champion} className="size-8" />
                        {champion.name}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </fieldset>
          )}

          <Tabs defaultValue="plan" className="flex shrink-0 flex-col gap-3">
            <TabsList aria-label="Node">
              <TabsTrigger value="plan">Plan</TabsTrigger>
              <TabsTrigger value="attack" className="gap-1.5">
                Attack info
                {deathCount > 0 && (
                  <>
                    <DeathMarks deaths={deathCount} />
                    <span className="sr-only">
                      {deathCount} {deathCount === 1 ? "death" : "deaths"}
                    </span>
                  </>
                )}
              </TabsTrigger>
            </TabsList>
            <TabsContent value="plan" className="flex flex-col gap-3">
              {canEdit && championId === undefined && suggestions.length > 0 && (
                <section aria-label="Suggested counters" className="flex shrink-0 flex-col gap-1">
                  <h3 className="text-caption text-fg-muted font-semibold tracking-[0.08em] uppercase">
                    No deaths here before
                  </h3>
                  <ul className="flex max-h-[30dvh] flex-col overflow-y-auto">
                    {suggestions.map(({ counter, entry }) => (
                      <li key={entry.championId}>
                        <button
                          type="button"
                          onClick={() => {
                            setChampionId(entry.championId);
                            setMemberId(undefined);
                            setAttackerQuery("");
                          }}
                          className="hover:bg-surface-2 text-small flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-md px-2 text-left"
                        >
                          <GlobalAvatar
                            champion={entry}
                            isGlobal={hasGlobal(entry, attackGlobal)}
                            icon={globalIcon}
                            size="size-9"
                          />
                          <span className="min-w-0 flex-1 truncate">{entry.name}</span>
                          <span className="text-caption text-fg-muted shrink-0 text-right">
                            {counter.wars} {counter.wars === 1 ? "war" : "wars"}
                            {!counter.currentGlobals && (
                              <span className="block">Other globals</span>
                            )}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {canEdit && championId === undefined && (
                <fieldset className="flex shrink-0 flex-col gap-2">
                  <SearchField
                    aria-label="Search attacker"
                    placeholder="Search the champion to attack with"
                    autoComplete="off"
                    value={attackerQuery}
                    {...attackerKeys.fieldProps}
                    aria-controls="war-attacker-results"
                    onKeyDown={attackerKeys.onKeyDown}
                    onChange={(event) => setAttackerQuery(event.target.value)}
                  />
                  {searching && (
                    <ul
                      id="war-attacker-results"
                      role="listbox"
                      aria-label="Attackers"
                      className="flex max-h-[30dvh] flex-col overflow-y-auto"
                    >
                      {attackerMatches.map(({ entry, owners }, index) => (
                        <li key={entry.championId} role="presentation">
                          <button
                            type="button"
                            role="option"
                            id={attackerKeys.optionId(index)}
                            aria-selected={index === attackerKeys.active}
                            tabIndex={-1}
                            onClick={() => {
                              setChampionId(entry.championId);
                              setMemberId(undefined);
                              setAttackerQuery("");
                            }}
                            className="hover:bg-surface-2 aria-selected:bg-surface-2 text-small flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-md px-2 text-left"
                          >
                            <GlobalAvatar
                              champion={entry}
                              isGlobal={hasGlobal(entry, attackGlobal)}
                              icon={globalIcon}
                              size="size-9"
                            />
                            <span className="min-w-0 flex-1 truncate">{entry.name}</span>
                            <span className="text-caption text-fg-muted shrink-0 text-right">
                              {entry.stars}★ {championStats(entry)}
                              <span className="block">
                                {reachable(owners).length}{" "}
                                {reachable(owners).length === 1 ? "player" : "players"}
                              </span>
                            </span>
                          </button>
                        </li>
                      ))}
                      {attackerMatches.length === 0 && (
                        <li className="text-small text-fg-muted px-2 py-2">
                          {candidates.length === 0
                            ? "No member of this battlegroup has a champion left to attack with."
                            : `Nobody can bring “${attackerQuery}”: not owned, on defense, banned or over the limit.`}
                        </li>
                      )}
                    </ul>
                  )}
                </fieldset>
              )}

              {canEdit && selected && (
                <label className="text-small text-fg-muted flex flex-col gap-1">
                  Player for {selected.entry.name} (optional)
                  <NativeSelect
                    value={memberId ?? ""}
                    onChange={(event) =>
                      setMemberId(
                        event.target.value === "" ? undefined : Number(event.target.value),
                      )
                    }
                  >
                    <option value="">No player yet</option>
                    {teamFirst(
                      reachable(selected.owners),
                      nodes,
                      selected.entry.championId,
                      node,
                      teams,
                    ).map(({ member: m, entry, inTeam }) => (
                      <option key={m.id} value={m.id}>
                        {m.name} · {entry.stars}★ {championStats(entry)}
                        {inTeam ? " · in team" : ""}
                      </option>
                    ))}
                  </NativeSelect>
                  {reachable(selected.owners).length < selected.owners.length && (
                    <span className="text-caption">
                      Players whose route cannot take this node are not listed.
                    </span>
                  )}
                </label>
              )}

              <section aria-label="Fight strategy" className="flex flex-col gap-2">
                <h3 className="text-caption text-fg-muted font-semibold tracking-[0.08em] uppercase">
                  Fight strategy
                </h3>
                <Textarea
                  aria-label="Fight plan"
                  rows={4}
                  maxLength={2000}
                  disabled={!canEdit}
                  placeholder="e.g. Do not block at once, force SP1, charge 5 bars and throw SP2…"
                  value={strategy}
                  onChange={(event) => setStrategy(event.target.value)}
                />
                <label className="text-small text-fg-muted flex flex-col gap-1">
                  YouTube link
                  <Input
                    type="url"
                    inputMode="url"
                    maxLength={500}
                    disabled={!canEdit}
                    placeholder="https://youtu.be/…"
                    value={videoUrl}
                    onChange={(event) => setVideoUrl(event.target.value)}
                  />
                </label>
                {/^https?:\/\/\S+$/i.test(videoUrl.trim()) && (
                  <Button
                    asChild
                    variant="ghost"
                    size="sm"
                    className={cn(actionButtonClass, "self-start")}
                  >
                    <a href={videoUrl.trim()} target="_blank" rel="noreferrer noopener">
                      Watch the fight <ExternalLink aria-hidden className="size-3.5" />
                    </a>
                  </Button>
                )}
              </section>

              <Effects
                node={node}
                effects={nodeEffects}
                global={defenseGlobal}
                icon={globalIcon}
                applies={defenderHasGlobal}
              />
              {attackGlobal && attackerHasGlobal && (
                <section
                  aria-label="Attack global"
                  className="border-accent-ink/50 bg-accent-soft rounded-md border p-3"
                >
                  <p className="text-small flex items-center gap-2 font-semibold">
                    <GlobalMark src={globalIcon} className="size-5" /> Attack global:{" "}
                    {attackGlobal.name}
                  </p>
                  {attackGlobal.lines.map((line) => (
                    <p key={line} className="text-small text-fg-muted">
                      {line}
                    </p>
                  ))}
                </section>
              )}
            </TabsContent>
            <TabsContent value="attack" className="flex flex-col gap-3">
              <p className="border-line bg-bg flex items-center justify-between gap-3 rounded-md border p-3">
                <span className="text-small font-semibold">Bonuses left</span>
                <output
                  className={`text-body-strong tabular-nums ${deathCount > 0 ? "text-danger" : ""}`}
                >
                  {bonusesLeft(deathList)} / {BONUSES_PER_NODE}
                </output>
              </p>
              {fighters.length === 0 ? (
                <p className="text-small text-fg-muted">
                  Choose the attacker in Plan to record deaths.
                </p>
              ) : (
                <ul aria-label="Deaths by champion" className="flex flex-col gap-2">
                  {fighters.map((champion) => {
                    const count = deaths.get(champion.id) ?? 0;
                    return (
                      <li key={champion.id} className="flex items-center gap-3">
                        <ChampionAvatar {...champion} className="size-9" />
                        <span className="text-small min-w-0 flex-1 truncate">{champion.name}</span>
                        <Button
                          size="sm"
                          className="size-11 px-0"
                          aria-label={`One death less for ${champion.name}`}
                          disabled={!canEdit || count === 0}
                          onClick={() => addDeaths(champion.id, -1)}
                        >
                          <Minus aria-hidden />
                        </Button>
                        <span
                          aria-label={`Deaths of ${champion.name}`}
                          className="text-body-strong w-6 text-center tabular-nums"
                        >
                          {count}
                        </span>
                        <Button
                          size="sm"
                          className="size-11 px-0"
                          aria-label={`One death more for ${champion.name}`}
                          disabled={!canEdit}
                          onClick={() => addDeaths(champion.id, 1)}
                        >
                          <Plus aria-hidden />
                        </Button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </TabsContent>
          </Tabs>

          {message && (
            <p role="alert" className="text-small text-danger flex items-start gap-2">
              <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" /> {message}
            </p>
          )}

          {canEdit ? (
            <div className="flex flex-wrap gap-2">
              <Button variant="primary" loading={pending} disabled={!changed} onClick={save}>
                Save node
              </Button>
              {current && (
                <Button variant="danger" className="ml-auto" onClick={() => setClearing(true)}>
                  <Trash2 aria-hidden /> Clear node
                </Button>
              )}
            </div>
          ) : (
            <p className="text-small text-fg-muted">Only officers can change the war plan.</p>
          )}
        </SheetContent>
      </Sheet>

      <Dialog open={asking} onOpenChange={setAsking}>
        <DialogContent className="md:w-[min(92vw,440px)]">
          <div className="flex flex-col gap-4 p-5">
            <DialogTitle>Discard your changes?</DialogTitle>
            <DialogDescription>What you changed on this node has not been saved.</DialogDescription>
            <div className="flex gap-2">
              <Button
                variant="danger"
                onClick={() => {
                  setAsking(false);
                  onClose();
                }}
              >
                Discard
              </Button>
              <DialogClose asChild>
                <Button>Keep editing</Button>
              </DialogClose>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={clearing} onOpenChange={setClearing}>
        <DialogContent className="md:w-[min(92vw,440px)]">
          <div className="flex flex-col gap-4 p-5">
            <DialogTitle>Clear node {node}?</DialogTitle>
            <DialogDescription>
              The defender, the attacker, the notes and the deaths of this node are removed.
            </DialogDescription>
            <div className="flex gap-2">
              <Button
                variant="danger"
                loading={pending}
                onClick={() => {
                  setClearing(false);
                  run(clearWarNode, { warId, battlegroup, node });
                }}
              >
                <Trash2 aria-hidden /> Clear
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
