"use client";

import { Badge } from "@mcoc/ui/badge";
import { Button } from "@mcoc/ui/button";
import { championClasses, type ChampionClass } from "@mcoc/db/schema";
import { ChampionAvatar } from "@mcoc/ui/champion-avatar";
import { ClassIcon } from "@mcoc/ui/class-icon";
import { ConfirmDialog } from "@mcoc/ui/confirm-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@mcoc/ui/dropdown-menu";
import { GlobalMark } from "@mcoc/ui/global-mark";
import { cn } from "@mcoc/ui/lib/cn";
import { WarMap, WarMapSlot } from "@mcoc/ui/war-map";
import {
  Check,
  ChevronDown,
  ClipboardCopy,
  Download,
  ListChecks,
  Map as MapIcon,
  Pencil,
  Skull,
  Table2,
  Trash2,
  TriangleAlert,
  UserX,
} from "lucide-react";
import { useMemo, useState, useTransition, type ReactNode } from "react";

import { Loader } from "@mcoc/ui/loader";

import { appLoaderVariant } from "@/lib/brand";
import { copyText } from "@/lib/copy-text";

import type { DefenseActionState } from "@/features/defense/actions";
import { MemberCard } from "@/features/defense/players-panel";
import { hasGlobal } from "@/features/defense/rules";
import type { DefenseMember, GlobalView } from "@/features/defense/types";
import { exportFileName } from "@/features/defense/export-names";
import { exportName } from "@/features/defense/types";

import { clearWarBattlegroup } from "./actions";
import { DeathMarks } from "./death-marks";
import { renderAttackMapImage, renderAttackPlayersImage } from "./export-image";
import type { VideoView } from "@/features/videos/types";

import { WarNodeSheet } from "./node-sheet";
import { PlayerSheet } from "./player-sheet";
import { markQuickFillGuideSeen } from "@/features/guide/actions";

import { QuickFill } from "./quick-fill";
import {
  bannedSet,
  broughtChampionIds,
  chatMessage,
  playerPlans,
  totalDeaths,
  type PlayerPlan,
  countingDeaths,
} from "./rules";
import type { ChampionLite, CleanCounter, WarNodeView, WarTeams } from "./types";

/**
 * The attack map of one battlegroup in a war: the opposing defenders on the nodes, a small badge
 * with the attacker we plan, the players with their path and fights, and a chat message to copy.
 */
export function WarBoard({
  warId,
  battlegroup,
  title,
  imageTitle,
  allianceName,
  nodes,
  cleanCounters,
  teams,
  members,
  champions,
  videos,
  videoSeason,
  onDefense,
  fixedBanIds,
  warBanIds,
  immuneIds,
  limit,
  canEdit,
  quickFillGuideSeen,
  quickFillGuideImageUrls,
  closed,
  nodeEffects,
  notifyAction,
  joinedAction,
  defenseGlobal,
  attackGlobal,
  globalIcon,
}: {
  warId: number;
  battlegroup: number;
  /** "ZA · War 3 · BG1", the first line of the chat message. */
  title: string;
  /** The heading of the exported images. */
  imageTitle: string;
  /** Used in the names of the exported images. */
  allianceName: string;
  nodes: readonly WarNodeView[];
  cleanCounters: readonly CleanCounter[];
  teams: WarTeams;
  members: readonly DefenseMember[];
  champions: readonly ChampionLite[];
  /** The fight videos of the alliance. */
  videos: readonly VideoView[];
  /** The season of the war being looked at, for a new fight video. */
  videoSeason: number;
  onDefense: Readonly<Record<number, readonly number[]>>;
  fixedBanIds: readonly number[];
  warBanIds: readonly number[];
  immuneIds: readonly number[];
  limit: number;
  canEdit: boolean;
  /** The officer already dismissed the quick fill guide. */
  quickFillGuideSeen: boolean;
  /** Address of each picture of the quick fill guide, by name. */
  quickFillGuideImageUrls: Readonly<Record<string, string>>;
  /** The war is over: nothing to complete, only what happened to look at and copy. */
  closed: boolean;
  nodeEffects: Record<number, readonly { title: string; effect: string }[]>;
  /** The button that tells the players about this plan, for who can send it. */
  notifyAction?: ReactNode;
  /** Who joined the attack, for officers. */
  joinedAction?: ReactNode;
  defenseGlobal: GlobalView | undefined;
  attackGlobal: GlobalView | undefined;
  globalIcon: string;
}) {
  const [node, setNode] = useState<number | undefined>();
  const [focus, setFocus] = useState<number | undefined>();
  /** Highlights the nodes nobody is assigned to, with or without a counter. */
  const [onlyFree, setOnlyFree] = useState(false);
  /** The player whose fights are being edited. */
  const [editing, setEditing] = useState<number | undefined>();
  const [quickFill, setQuickFill] = useState(false);
  const [guideSeen, setGuideSeen] = useState(quickFillGuideSeen);
  /** One class shown in the usable-champion cards of every player. */
  const [onlyClass, setOnlyClass] = useState<ChampionClass | undefined>();
  const [confirmClear, setConfirmClear] = useState(false);
  const [copied, setCopied] = useState<string | undefined>();
  const [pending, startTransition] = useTransition();
  /** The nodes as they were when a save started: until new ones arrive the map is stale. */
  const [savedFrom, setSavedFrom] = useState<readonly WarNodeView[] | undefined>();
  const updating =
    (pending || savedFrom === nodes) &&
    node === undefined &&
    editing === undefined &&
    !quickFill &&
    !confirmClear;

  const banned = useMemo(
    () => bannedSet(fixedBanIds, warBanIds, immuneIds),
    [fixedBanIds, warBanIds, immuneIds],
  );
  const immune = useMemo(() => new Set(immuneIds), [immuneIds]);
  const byNode = new Map(nodes.map((n) => [n.node, n]));
  const plans = useMemo(
    () => playerPlans(members, nodes, limit, teams),
    [members, nodes, limit, teams],
  );
  const conflictNodes = new Set(plans.flatMap((plan) => [...plan.conflicts]));
  const focused = plans.find((plan) => plan.memberId === focus);
  const bannedNames = [...new Set([...fixedBanIds, ...warBanIds])]
    .map((id) => champions.find((c) => c.id === id)?.name)
    .filter((name): name is string => name !== undefined);

  const copy = async (key: string, selection: readonly PlayerPlan[]) => {
    setExportError(undefined);
    const done = await copyText(chatMessage({ title, banned: bannedNames, plans: selection }));
    if (!done) {
      setExportError("The text could not be copied on this device.");
      return;
    }
    setCopied(key);
    setTimeout(() => setCopied(undefined), 2000);
  };

  const [exportError, setExportError] = useState<string | undefined>();
  const exportImage = async (kind: "map" | "players") => {
    setExportError(undefined);
    const options = {
      globalIcon,
      hasGlobal: (defender: ChampionLite) =>
        hasGlobal({ championId: defender.id, tags: defender.tags }, defenseGlobal),
      banned: [...new Set([...fixedBanIds, ...warBanIds])]
        .map((id) => champions.find((c) => c.id === id))
        .filter((c): c is ChampionLite => c !== undefined),
    };
    const blob =
      kind === "map"
        ? await renderAttackMapImage(imageTitle, nodes, conflictNodes, options)
        : await renderAttackPlayersImage(imageTitle, plans, limit, options);
    if (!blob) {
      setExportError("The image could not be created. Try again, or reload the page.");
      return;
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = exportFileName(allianceName, battlegroup, kind, new Date(), "ATK");
    link.click();
    URL.revokeObjectURL(url);
  };

  const renderNode = (number: number) => {
    const entry = byNode.get(number);
    const attacker = entry?.attacker;
    const conflict = conflictNodes.has(number);
    const deaths = totalDeaths(entry?.deaths ?? []);
    const dimmed = onlyFree
      ? attacker?.memberId != null
      : focused !== undefined && attacker?.memberId !== focused.memberId;
    const global = entry?.defender
      ? hasGlobal({ championId: entry.defender.id, tags: entry.defender.tags }, defenseGlobal)
      : false;
    return (
      <span className={cn("transition-opacity", dimmed && "opacity-25")}>
        <WarMapSlot
          number={number}
          danger={conflict}
          selected={node === number}
          description={
            entry?.defender || attacker
              ? `${entry?.defender ? `defender ${entry.defender.name}` : "no defender"}${attacker ? `, attacked ${attacker.memberName ? `by ${attacker.memberName} ` : ""}with ${attacker.champion.name}` : ""}${conflict ? ", breaks the route" : ""}${deaths > 0 ? `, ${deaths} ${deaths === 1 ? "death" : "deaths"}` : ""}`
              : undefined
          }
          onClick={() => setNode(number)}
        >
          {(entry?.defender || attacker) && (
            <span className="relative flex justify-center">
              {entry?.defender ? (
                <ChampionAvatar
                  {...entry.defender}
                  danger={conflict}
                  className="size-[clamp(30px,8vw,52px)]"
                />
              ) : (
                <span
                  aria-hidden
                  className={cn(
                    "bg-surface-2/40 size-[clamp(30px,8vw,52px)] rounded-full border-2 border-dashed",
                    conflict ? "border-danger" : "border-fg-muted/60",
                  )}
                />
              )}
              {deaths > 0 && (
                <DeathMarks
                  deaths={deaths}
                  className="absolute bottom-full left-1/2 z-10 -translate-x-1/2"
                />
              )}
              {global && (
                <GlobalMark
                  src={globalIcon}
                  data-global
                  className="absolute -bottom-1 -left-1 size-[clamp(18px,4.5vw,26px)] drop-shadow-[0_0_2px_rgba(0,0,0,0.9)]"
                />
              )}
              {attacker && (
                <ChampionAvatar
                  {...attacker.champion}
                  danger={conflict}
                  className="absolute -right-1 -bottom-1 size-[clamp(16px,4vw,24px)] border"
                />
              )}
            </span>
          )}
        </WarMapSlot>
      </span>
    );
  };

  const assigned = nodes.filter((n) => n.attacker).length;
  const withDefender = nodes.filter((n) => n.defender).length;
  const unassigned = 50 - nodes.filter((n) => n.attacker?.memberId != null).length;
  const editedMember = members.find((m) => m.id === editing);
  // With every node taken the toggle goes away, so the whole map lights up again.
  if (onlyFree && unassigned === 0) setOnlyFree(false);
  const deathsHere = nodes.reduce((total, n) => total + totalDeaths(n.deaths), 0);
  const disabledIds = new Set(members.filter((m) => m.disabled).map((m) => m.id));
  // Removed players have nothing left to complete: they cannot be given more.
  const incomplete = plans.filter(
    (plan) => plan.missingSteps.length > 0 && !disabledIds.has(plan.memberId),
  ).length;
  const active = members.filter((m) => !m.disabled);
  // A closed war lists who had a part in it.
  const listed = closed
    ? plans.filter((plan) => plan.nodes.length > 0 || plan.champions.length > 0)
    : plans;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p
          className="text-small text-fg-muted flex flex-wrap items-center gap-x-3"
          aria-live="polite"
          data-tour="war-progress"
        >
          <span>
            Defenders <span className="text-fg font-semibold tabular-nums">{withDefender}/50</span>
          </span>
          <span>
            Attackers <span className="text-fg font-semibold tabular-nums">{assigned}/50</span>
          </span>
          {conflictNodes.size > 0 && (
            <span className="text-danger flex items-center gap-1">
              <TriangleAlert aria-hidden className="size-4" />
              {conflictNodes.size} nodes break a route
            </span>
          )}
        </p>
        {joinedAction}
        <div className="flex flex-wrap gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                size="sm"
                disabled={assigned === 0 && withDefender === 0}
                data-tour="war-export"
              >
                <Download aria-hidden /> Export<span className="max-md:hidden"> image</span>{" "}
                <ChevronDown aria-hidden />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => void exportImage("map")}>
                <MapIcon aria-hidden size={16} /> Map
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={assigned === 0}
                onSelect={() => void exportImage("players")}
              >
                <Table2 aria-hidden size={16} /> Players and assignments
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          {notifyAction}
          {canEdit && (
            <Button size="sm" aria-label="Quick fill defenders" onClick={() => setQuickFill(true)}>
              <ListChecks aria-hidden /> <span className="max-md:hidden">Quick fill</span>
            </Button>
          )}
          {canEdit && (
            <Button
              size="sm"
              variant="danger"
              disabled={nodes.length === 0}
              data-tour="plan-clear"
              onClick={() => setConfirmClear(true)}
            >
              <Trash2 aria-hidden /> Clear BG{battlegroup}
            </Button>
          )}
        </div>
      </div>

      {exportError && (
        <p role="alert" className="text-small text-danger">
          {exportError}
        </p>
      )}

      <div className="grid items-start gap-4 xl:grid-cols-[1fr_320px]">
        <div className="relative" aria-busy={updating || undefined}>
          <WarMap renderNode={renderNode} />
          {updating && (
            <div className="bg-bg/70 rounded-card absolute inset-0 z-10">
              <div className="sticky top-[calc(46vh-1rem)] -translate-y-1/2">
                <Loader
                  variant={appLoaderVariant}
                  size={120}
                  label="Updating the map"
                  className="min-h-0 pb-0"
                />
              </div>
            </div>
          )}
        </div>

        <section
          aria-labelledby="players-title"
          className="border-line bg-surface flex flex-col gap-3 rounded-md border p-3 xl:sticky xl:top-4"
        >
          {closed ? (
            <h2 id="players-title" className="heading text-lg font-bold">
              Players
            </h2>
          ) : (
            <h2
              id="players-title"
              className={cn(
                "heading flex items-center gap-2 text-lg font-bold",
                unassigned === 0 ? "text-success" : "text-danger",
              )}
            >
              {unassigned === 0 ? (
                <Check aria-hidden className="size-5" />
              ) : (
                <TriangleAlert aria-hidden className="size-5" />
              )}
              {unassigned === 0 ? "Plan complete" : `${unassigned} nodes to assign`}
            </h2>
          )}
          <p
            className="text-small text-fg-muted flex items-center gap-1.5 tabular-nums"
            data-tour="war-deaths"
          >
            <Skull aria-hidden className="size-4" />
            Deaths BG{battlegroup} <span className="text-fg font-semibold">{deathsHere}</span>
            <span aria-hidden>·</span>
            Counting <span className="text-fg font-semibold">{countingDeaths(nodes)}</span>
          </p>
          {!closed && unassigned > 0 && (
            <Button
              size="sm"
              variant={onlyFree ? "primary" : "secondary"}
              aria-pressed={onlyFree}
              data-tour="war-free-nodes"
              onClick={() => {
                setOnlyFree(!onlyFree);
                setFocus(undefined);
              }}
            >
              <UserX aria-hidden /> Show nodes without player
            </Button>
          )}
          {!closed && (
            <p className="text-small text-fg-muted flex items-center justify-between gap-2">
              <span>Players</span>
              {incomplete > 0 && (
                <span className="text-danger tabular-nums">{incomplete} to complete</span>
              )}
            </p>
          )}
          <ul className="grid grid-cols-2 gap-2" data-tour="war-players">
            {listed.map((plan) => {
              const problem = plan.overLimit || plan.conflicts.size > 0;
              const disabled = disabledIds.has(plan.memberId);
              const missing = !closed && !disabled && plan.missingSteps.length > 0;
              const slots =
                disabled || closed ? plan.champions.length : Math.max(limit, plan.champions.length);
              return (
                <li key={plan.memberId}>
                  <div
                    className={cn(
                      "border-line bg-surface-2/40 flex h-full flex-col gap-1.5 rounded-md border border-l-4 p-2",
                      missing || problem || disabled
                        ? "border-l-danger"
                        : closed
                          ? "border-l-line"
                          : "border-l-success",
                      focus === plan.memberId && "border-accent-ink bg-accent-soft",
                    )}
                  >
                    <button
                      type="button"
                      aria-pressed={focus === plan.memberId}
                      onClick={() => {
                        setOnlyFree(false);
                        setFocus(focus === plan.memberId ? undefined : plan.memberId);
                      }}
                      className="-my-1.5 flex w-full min-w-0 cursor-pointer flex-col items-start gap-1 py-1.5 text-left"
                    >
                      <span className="text-body-strong w-full truncate">
                        {exportName({ telegramName: plan.telegramName, memberName: plan.name })}
                      </span>
                      {disabled && <Badge tone="danger">Removed</Badge>}
                    </button>
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-caption text-fg-muted min-w-0 truncate tabular-nums">
                        {plan.nodes.length === 0
                          ? "No fights yet"
                          : plan.path
                            ? `Path ${plan.path}`
                            : "No path"}
                      </span>
                      {canEdit && !disabled && (
                        <button
                          type="button"
                          aria-label={`Edit the team of ${plan.name}`}
                          onClick={() => setEditing(plan.memberId)}
                          className="text-fg-muted hover:text-accent-ink -my-1 flex size-8 shrink-0 cursor-pointer items-center justify-center"
                        >
                          <Pencil aria-hidden className="size-4" />
                        </button>
                      )}
                    </div>
                    {/* Both lines are always there, so the champions line up from card to card. */}
                    <span className="text-caption text-fg-muted w-full truncate tabular-nums">
                      {plan.nodes.length > 0
                        ? `${plan.nodes.length} ${plan.nodes.length === 1 ? "fight" : "fights"}`
                        : "\u00a0"}
                    </span>
                    <span className="text-caption text-danger w-full truncate">
                      {plan.nodes.length > 0 && missing
                        ? `Missing step ${plan.missingSteps.join(", ")}`
                        : "\u00a0"}
                    </span>
                    <span className="flex gap-1" aria-label="Champions to bring">
                      {Array.from({ length: slots }, (_, index) => {
                        const champion = plan.champions[index];
                        return champion ? (
                          <ChampionAvatar key={champion.id} {...champion} className="size-7" />
                        ) : canEdit ? (
                          <button
                            key={`empty-${index}`}
                            type="button"
                            aria-label={`Champion missing: add one to the team of ${plan.name}`}
                            onClick={() => setEditing(plan.memberId)}
                            className="border-fg-muted/60 hover:border-accent-ink text-fg-muted relative flex size-7 cursor-pointer items-center justify-center rounded-full border-2 border-dashed after:absolute after:-inset-x-0.5 after:-inset-y-2"
                          >
                            +
                          </button>
                        ) : (
                          <span
                            key={`empty-${index}`}
                            aria-label="Champion missing"
                            className="border-fg-muted/60 size-7 rounded-full border-2 border-dashed"
                          />
                        );
                      })}
                    </span>
                    {plan.overLimit && (
                      <p className="text-caption text-danger">
                        More than {limit} different champions.
                      </p>
                    )}
                    {plan.conflicts.size > 0 && (
                      <p className="text-caption text-danger">
                        Route breaks at node {[...plan.conflicts].sort((a, b) => a - b).join(", ")}.
                      </p>
                    )}
                    {focus === plan.memberId && plan.nodes.length > 0 && (
                      <p className="text-caption text-fg-muted">
                        Nodes:{" "}
                        <span className="text-fg tabular-nums">
                          {plan.nodes.map((n) => n.node).join(", ")}
                        </span>
                      </p>
                    )}
                    {focus === plan.memberId && plan.nodes.length > 0 && (
                      <Button size="sm" onClick={() => void copy(`p${plan.memberId}`, [plan])}>
                        {copied === `p${plan.memberId}` ? (
                          <Check aria-hidden />
                        ) : (
                          <ClipboardCopy aria-hidden />
                        )}{" "}
                        Copy fights
                      </Button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
          {closed && listed.length === 0 && (
            <p className="text-small text-fg-muted">Nobody of this battlegroup had a fight.</p>
          )}
          {!closed && members.length === 0 && (
            <p className="text-small text-fg-muted">
              This battlegroup has no members yet. Add them in Members.
            </p>
          )}
        </section>
      </div>

      {/* Rosters are for planning: a read-only viewer has none to show. */}
      {canEdit && active.length > 0 && (
        <section aria-labelledby="usable-title" className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2
              id="usable-title"
              className="heading text-caption text-fg-muted font-bold tracking-[0.1em] uppercase"
            >
              7★ rank 5 and 4 champions the players can use
            </h2>
            <div role="group" aria-label="Class" className="flex gap-1.5">
              {championClasses.map((value) => (
                <button
                  key={value}
                  type="button"
                  aria-label={value}
                  aria-pressed={onlyClass === value}
                  onClick={() => setOnlyClass(onlyClass === value ? undefined : value)}
                  className={cn(
                    "flex size-10 cursor-pointer items-center justify-center rounded-md border",
                    onlyClass === value
                      ? "border-accent-ink bg-accent-soft"
                      : "border-line hover:border-accent-ink",
                    onlyClass !== undefined && onlyClass !== value && "opacity-50",
                  )}
                >
                  <ClassIcon championClass={value} size={22} />
                </button>
              ))}
            </div>
          </div>
          <div className="grid items-start gap-3 md:grid-cols-2 xl:grid-cols-3">
            {active.map((member) => {
              const brought = broughtChampionIds(nodes, member.id, undefined, teams);
              return (
                <MemberCard
                  key={member.id}
                  member={member}
                  // Banned champions and the ones on this member's defense are not offered at all.
                  hidden={new Set([...banned, ...(onDefense[member.id] ?? [])])}
                  ticked={brought}
                  onlyClass={onlyClass}
                  preselectRank={false}
                  tickNote="Already fighting in this war"
                  counter={
                    <span
                      className="ml-1 font-semibold tabular-nums"
                      aria-label="Champions brought"
                    >
                      {brought.size}/{limit}
                    </span>
                  }
                  defenseGlobal={attackGlobal}
                  globalIcon={globalIcon}
                />
              );
            })}
          </div>
        </section>
      )}

      {node !== undefined && (
        <WarNodeSheet
          // A fresh panel for every node, so no choice leaks from one to the next.
          key={node}
          warId={warId}
          battlegroup={battlegroup}
          node={node}
          nodes={nodes}
          cleanCounters={cleanCounters}
          teams={teams}
          members={members}
          champions={champions}
          onDefense={onDefense}
          banned={banned}
          immune={immune}
          limit={limit}
          canEdit={canEdit}
          closed={closed}
          nodeEffects={nodeEffects[node] ?? []}
          defenseGlobal={defenseGlobal}
          attackGlobal={attackGlobal}
          globalIcon={globalIcon}
          videos={videos}
          videoSeason={videoSeason}
          onClose={() => setNode(undefined)}
          onSaving={(saving) => setSavedFrom(saving ? nodes : undefined)}
          // With a player in focus, the focus follows the player given the node, not the old one.
          onSaved={(memberId) => setFocus((now) => (now === undefined ? now : (memberId ?? now)))}
        />
      )}

      {editedMember && (
        <PlayerSheet
          key={editedMember.id}
          warId={warId}
          battlegroup={battlegroup}
          member={editedMember}
          nodes={nodes}
          teams={teams}
          onDefense={onDefense[editedMember.id] ?? []}
          banned={banned}
          immune={immune}
          limit={limit}
          onClose={() => setEditing(undefined)}
          onSaving={(saving) => setSavedFrom(saving ? nodes : undefined)}
        />
      )}

      {quickFill && (
        <QuickFill
          warId={warId}
          battlegroup={battlegroup}
          nodes={nodes}
          champions={champions}
          guideSeen={guideSeen}
          guideImageUrls={quickFillGuideImageUrls}
          onGuideDone={() => {
            if (guideSeen) return;
            setGuideSeen(true);
            void markQuickFillGuideSeen();
          }}
          onClose={() => setQuickFill(false)}
          onSaving={(saving) => setSavedFrom(saving ? nodes : undefined)}
        />
      )}

      <ConfirmDialog
        open={confirmClear}
        onOpenChange={setConfirmClear}
        title={`Clear battlegroup ${battlegroup}?`}
        description={`The opposing defenders, attackers, teams and notes of its ${nodes.length} nodes are removed. The other groups are not touched.`}
        confirmLabel={
          <>
            <Trash2 aria-hidden /> Clear
          </>
        }
        pending={pending}
        closeOnConfirm={false}
        onConfirm={() => {
          const data = new FormData();
          data.set("warId", String(warId));
          data.set("battlegroup", String(battlegroup));
          startTransition(async () => {
            const result: DefenseActionState = await clearWarBattlegroup({ ok: false }, data);
            if (result.ok) setConfirmClear(false);
          });
        }}
      />
    </div>
  );
}
