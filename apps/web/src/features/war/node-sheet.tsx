"use client";

import { Badge } from "@mcoc/ui/badge";
import { Button } from "@mcoc/ui/button";
import { cn } from "@mcoc/ui/lib/cn";

import { actionButtonClass } from "@/features/shared/action-link";
import { ChampionAvatar, GlobalAvatar } from "@mcoc/ui/champion-avatar";
import { ChampionRow, ChampionRowHeader } from "@mcoc/ui/champion-row";
import { ActionButton } from "@mcoc/ui/action-button";
import { ChampionSearch } from "@mcoc/ui/champion-search";
import { searchByName } from "@mcoc/ui/lib/champion-match";
import { championClassLabels } from "@mcoc/ui/champion-card";
import { ConfirmDialog } from "@mcoc/ui/confirm-dialog";
import { GlobalMark } from "@mcoc/ui/global-mark";
import { Input, Textarea } from "@mcoc/ui/input";
import { Panel, PanelBody, PanelFooter, PanelHeader } from "@mcoc/ui/panel";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@mcoc/ui/tabs";
import { ExternalLink, Minus, Plus, Save, Trash2, TriangleAlert, X } from "lucide-react";
import { useMemo, useState, useTransition } from "react";

import type { DefenseActionState } from "@/features/defense/actions";
import { hasGlobal } from "@/features/defense/rules";
import { NodeEffects } from "@/features/shared/node-effects";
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

/** Champions listed at once in the attacker search: each brings a line per player. */
const MAX_CHAMPIONS = 8;

/** One line of the attacker search: a player who can bring the champion (none: the champion alone). */
interface AttackerResult {
  candidate: { entry: OwnedChampion; owners: Owner[] };
  owner: (Owner & { inTeam: boolean; free: number }) | undefined;
  /** Players who can bring the champion on this node. */
  total: number;
}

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
  closed = false,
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
  /** The war is closed, which is why nothing can be changed. */
  closed?: boolean;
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
  /** Choosing the player of the champion already on the node: the search is on that champion. */
  const [changingPlayer, setChangingPlayer] = useState(false);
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
        : searchByName(champions, defenderQuery, (c) => c.name, MAX_RESULTS),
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
  /** Who can be picked for this node: not those whose other fights rule it out. */
  const reachable = (owners: readonly Owner[]) =>
    owners.filter(
      (o) => o.member.id === current?.attacker?.memberId || canReach(nodes, o.member.id, node),
    );
  const attackerMatches = useMemo(() => {
    const own = changingPlayer
      ? candidates.find((c) => c.entry.championId === championId)
      : undefined;
    const matching =
      own && attackerQuery === own.entry.name
        ? [own]
        : attackerQuery.trim() === ""
          ? []
          : searchByName(candidates, attackerQuery, ({ entry }) => entry.name, MAX_CHAMPIONS);
    return matching.flatMap((candidate): AttackerResult[] => {
      const owners = teamFirst(
        reachable(candidate.owners),
        nodes,
        candidate.entry.championId,
        node,
        teams,
      ).map((o) => ({
        ...o,
        free: limit - broughtChampionIds(nodes, o.member.id, node, teams).size,
      }));
      return owners.length === 0
        ? [{ candidate, owner: undefined, total: 0 }]
        : owners.map((owner) => ({ candidate, owner, total: owners.length }));
    });
    // `reachable` only reads `nodes`, `node` and `current`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [candidates, attackerQuery, changingPlayer, championId, nodes, node, teams, limit, current]);
  const selected = candidates.find(({ entry }) => entry.championId === championId);
  const owner = selected?.owners.find((o) => o.member.id === memberId);
  /** The counter as saved, for when nobody can bring it any more (it still has to be visible). */
  const saved = current?.attacker?.champion.id === championId ? current?.attacker : undefined;
  const shownChampion = selected?.entry ?? saved?.champion;
  /**
   * The saved player when they cannot be picked (removed, or not in this battlegroup of the war), and
   * always when only looking: they stay on the node until an officer changes it.
   */
  const savedMember = members.find((m) => m.id === saved?.memberId);
  const planned =
    saved?.memberId != null && (!canEdit || !savedMember || savedMember.disabled)
      ? {
          id: saved.memberId,
          name: savedMember?.name ?? saved.memberName ?? "",
          removed: savedMember?.disabled ?? false,
        }
      : undefined;
  const kept = planned !== undefined && planned.id === memberId ? planned : undefined;
  const attackerStars = kept
    ? (saved?.stars ?? undefined)
    : (owner?.entry.stars ?? selected?.entry.stars ?? saved?.stars ?? undefined);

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
  const chosenPlayer = owner?.member.id ?? kept?.id;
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
    chosenPlayer !== (current?.attacker?.memberId ?? undefined) ||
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
        attackerMemberId: chosenPlayer,
        attackerChampionId: championId,
        attackerStars,
        strategy,
        videoUrl,
        deaths: deathsChanged ? JSON.stringify(deathList) : undefined,
      },
      () => onSaved?.(chosenPlayer),
    );

  const chooseAttacker = (id: number, player?: number) => {
    setChampionId(id);
    setMemberId(player);
    setAttackerQuery("");
    setChangingPlayer(false);
  };
  /** The global's icon, for the champions the attack global applies to. */
  const iconFor = (champion: Parameters<typeof hasGlobal>[0]) =>
    hasGlobal(champion, attackGlobal) ? globalIcon : undefined;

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
      <Panel onClose={requestClose}>
        <PanelHeader title={`BG${battlegroup} · Node ${node}`} />
        <PanelBody>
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
                    globalIcon={defenderHasGlobal ? globalIcon : undefined}
                    className="size-14"
                  />
                  <span className="text-small font-semibold">{defender.name}</span>
                  <span className="text-caption text-fg-muted min-h-8">Opposing defender</span>
                  {canEdit && (
                    <Button
                      size="sm"
                      className="mt-auto"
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
                    globalIcon={attackerHasGlobal ? globalIcon : undefined}
                    className="size-14"
                    danger={conflict}
                  />
                  <span className="text-small font-semibold">{shownChampion.name}</span>
                  {kept ? (
                    // Beside the name, within the two lines every player line has: a long name
                    // wraps, then is cut, and the buttons of both sides stay level.
                    <span className="flex min-h-8 max-w-full items-start justify-center gap-1.5">
                      <span className="text-caption text-fg-muted line-clamp-2 min-w-0 wrap-anywhere">
                        {kept.name}
                      </span>
                      {kept.removed && (
                        <Badge tone="danger" className="shrink-0">
                          Removed
                        </Badge>
                      )}
                    </span>
                  ) : (
                    // Two lines at most, each cut at the edge: the buttons of both sides stay level.
                    <span className="text-caption text-fg-muted min-h-8 w-full min-w-0">
                      {owner ? (
                        <>
                          <span className="block truncate">{owner.member.name}</span>
                          <span className="block truncate">
                            {owner.entry.stars}★ {championStats(owner.entry)}
                          </span>
                        </>
                      ) : (
                        "No player yet"
                      )}
                    </span>
                  )}
                  {canEdit && (
                    <div className="mt-auto flex items-center gap-1.5">
                      {selected && (
                        <ActionButton
                          size="sm"
                          action={memberId === undefined ? "add" : "edit"}
                          label={memberId === undefined ? "Pick player" : "Change player"}
                          // Icon only at every width, as tall as Remove: next to Remove it would not fit the half card.
                          className="size-8 px-0 max-md:size-8 [&>span]:sr-only"
                          onClick={() => {
                            setChangingPlayer(true);
                            setAttackerQuery(selected.entry.name);
                          }}
                        />
                      )}
                      <Button
                        size="sm"
                        onClick={() => {
                          setChampionId(undefined);
                          setMemberId(undefined);
                          setAttackerQuery("");
                          setChangingPlayer(false);
                        }}
                      >
                        <X aria-hidden /> Remove
                      </Button>
                    </div>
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
            <ChampionSearch
              label="Search opposing defender"
              placeholder="Search the opposing defender"
              listLabel="Opposing defenders"
              autoFocus={!current}
              query={defenderQuery}
              onQueryChange={setDefenderQuery}
              results={defenderMatches}
              resultKey={(champion) => champion.id}
              row={(champion) => ({
                champion,
                detail: championClassLabels[champion.championClass],
              })}
              onPick={(champion) => setDefenderId(champion.id)}
              empty={`No champion matches “${defenderQuery}”.`}
            />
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
                  <ul className="flex flex-col">
                    {suggestions.map(({ counter, entry }) => (
                      <li key={entry.championId}>
                        <ChampionRow
                          champion={entry}
                          globalIcon={iconFor(entry)}
                          detail={`${counter.wars} ${counter.wars === 1 ? "war" : "wars"}`}
                          subdetail={counter.currentGlobals ? undefined : "Other globals"}
                          onClick={() => chooseAttacker(entry.championId)}
                        />
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {canEdit && (championId === undefined || changingPlayer) && (
                <ChampionSearch
                  label="Search attacker"
                  placeholder="Search the champion to attack with"
                  listLabel="Attackers"
                  autoFocus={changingPlayer}
                  selectText
                  query={attackerQuery}
                  onQueryChange={(value) => {
                    setAttackerQuery(value);
                    // Clearing the search while choosing a player is the way back.
                    if (value === "") setChangingPlayer(false);
                  }}
                  results={attackerMatches}
                  resultKey={({ candidate, owner }) =>
                    `${candidate.entry.championId}:${owner?.member.id ?? ""}`
                  }
                  groupHeader={({ candidate, total }, previous) => {
                    if (previous?.candidate.entry.championId === candidate.entry.championId) {
                      return undefined;
                    }
                    const { entry } = candidate;
                    return (
                      <ChampionRowHeader
                        champion={entry}
                        globalIcon={iconFor(entry)}
                        note={
                          <span className="text-accent-ink text-caption block">
                            Tap for no player yet
                          </span>
                        }
                        trailing={`${total} ${total === 1 ? "player" : "players"}`}
                        onClick={() => chooseAttacker(entry.championId)}
                      />
                    );
                  }}
                  row={({ owner }) =>
                    owner && {
                      // The player's name; the portrait is already on the header above.
                      champion: { ...owner.entry, name: owner.member.name },
                      hideAvatar: true,
                      detail: `${owner.entry.stars}★ ${championStats(owner.entry)}`,
                      trailing: owner.inTeam ? "In team" : `${owner.free}/${limit} free`,
                    }
                  }
                  onPick={({ candidate, owner }) =>
                    chooseAttacker(candidate.entry.championId, owner?.member.id)
                  }
                  empty={
                    candidates.length === 0
                      ? "No member of this battlegroup has a champion left to attack with."
                      : `Nobody can bring “${attackerQuery}”: not owned, on defense, banned or over the limit.`
                  }
                />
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
                  placeholder={
                    canEdit
                      ? "Officers: explain how to play this node if it is tricky. Players read it here."
                      : "No instructions from the officers for this node."
                  }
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

              <NodeEffects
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
            <>
              <Button
                variant="primary"
                className="flex-1"
                loading={pending}
                disabled={!changed}
                onClick={save}
              >
                <Save aria-hidden /> Save node
              </Button>
              {current && (
                <Button variant="danger" onClick={() => setClearing(true)}>
                  <Trash2 aria-hidden /> Clear node
                </Button>
              )}
            </>
          ) : (
            <p className="text-small text-fg-muted">
              {closed ? "This war is closed." : "Only officers can change the war plan."}
            </p>
          )}
        </PanelFooter>
      </Panel>

      <ConfirmDialog
        open={asking}
        onOpenChange={setAsking}
        title="Discard your changes?"
        description="What you changed on this node has not been saved."
        confirmLabel="Discard"
        cancelLabel="Keep editing"
        onConfirm={onClose}
      />
      <ConfirmDialog
        open={clearing}
        onOpenChange={setClearing}
        title={`Clear node ${node}?`}
        description="The defender, the attacker, the notes and the deaths of this node are removed."
        confirmLabel={
          <>
            <Trash2 aria-hidden /> Clear
          </>
        }
        pending={pending}
        onConfirm={() => run(clearWarNode, { warId, battlegroup, node })}
      />
    </>
  );
}
