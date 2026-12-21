"use client";

import { Button } from "@mcoc/ui/button";
import { ChampionAvatar } from "@mcoc/ui/champion-avatar";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@mcoc/ui/dialog";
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
  Table2,
  Trash2,
  TriangleAlert,
  X,
} from "lucide-react";
import { useLayoutEffect, useMemo, useRef, useState, useTransition } from "react";

import { Loader } from "@mcoc/ui/loader";

import { appLoaderVariant } from "@/lib/brand";

import type { DefenseActionState } from "@/features/defense/actions";
import { hasGlobal } from "@/features/defense/rules";
import type { DefenseMember, GlobalView } from "@/features/defense/types";
import { exportFileName } from "@/features/defense/export-names";
import { exportName } from "@/features/defense/types";

import { clearWarBattlegroup } from "./actions";
import { renderAttackMapImage, renderAttackPlayersImage } from "./export-image";
import { WarNodeSheet } from "./node-sheet";
import { QuickFill } from "./quick-fill";
import { bannedSet, chatMessage, playerPlans, type PlayerPlan } from "./rules";
import type { ChampionLite, WarNodeView } from "./types";

/**
 * The attack map of one battlegroup in a war: the opposing defenders on the nodes, a small badge
 * with the attacker we plan, the players with their path and fights, and a chat message to copy.
 */
export function WarBoard({
  warId,
  battlegroup,
  title,
  allianceName,
  nodes,
  members,
  champions,
  onDefense,
  fixedBanIds,
  warBanIds,
  immuneIds,
  limit,
  canEdit,
  nodeEffects,
  defenseGlobal,
  attackGlobal,
  globalIcon,
}: {
  warId: number;
  battlegroup: number;
  /** "ZA · War 3 · BG1", the first line of the chat message. */
  title: string;
  /** Used in the names of the exported images. */
  allianceName: string;
  nodes: readonly WarNodeView[];
  members: readonly DefenseMember[];
  champions: readonly ChampionLite[];
  onDefense: Readonly<Record<number, readonly number[]>>;
  fixedBanIds: readonly number[];
  warBanIds: readonly number[];
  immuneIds: readonly number[];
  limit: number;
  canEdit: boolean;
  nodeEffects: Record<number, readonly { title: string; effect: string }[]>;
  defenseGlobal: GlobalView | undefined;
  attackGlobal: GlobalView | undefined;
  globalIcon: string;
}) {
  const [node, setNode] = useState<number | undefined>();
  const [focus, setFocus] = useState<number | undefined>();
  const [quickFill, setQuickFill] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [copied, setCopied] = useState<string | undefined>();
  const [pending, startTransition] = useTransition();
  /** The nodes as they were when a save started: until new ones arrive the map is stale. */
  const [savedFrom, setSavedFrom] = useState<readonly WarNodeView[] | undefined>();
  const updating =
    (pending || savedFrom === nodes) && node === undefined && !quickFill && !confirmClear;

  const banned = useMemo(
    () => bannedSet(fixedBanIds, warBanIds, immuneIds),
    [fixedBanIds, warBanIds, immuneIds],
  );
  const immune = useMemo(() => new Set(immuneIds), [immuneIds]);
  const byNode = new Map(nodes.map((n) => [n.node, n]));
  const plans = useMemo(() => playerPlans(members, nodes, limit), [members, nodes, limit]);
  const conflictNodes = new Set(plans.flatMap((plan) => [...plan.conflicts]));
  const focused = plans.find((plan) => plan.memberId === focus);
  const bannedNames = [...new Set([...fixedBanIds, ...warBanIds])]
    .map((id) => champions.find((c) => c.id === id)?.name)
    .filter((name): name is string => name !== undefined);

  const mapRef = useRef<HTMLDivElement>(null);
  const [route, setRoute] = useState<{ points: string; width: number; height: number }>();
  const routeKey = focused ? focused.nodes.map((n) => n.node).join(",") : "";
  useLayoutEffect(() => {
    const box = mapRef.current;
    const numbers = routeKey === "" ? [] : routeKey.split(",").map(Number);
    if (!box || numbers.length < 2) {
      setRoute(undefined);
      return;
    }
    const measure = () => {
      const base = box.getBoundingClientRect();
      const points = numbers.flatMap((n) => {
        const circle = box.querySelector(`[data-node="${n}"]`)?.firstElementChild;
        if (!circle) return [];
        const rect = circle.getBoundingClientRect();
        return [
          `${rect.left - base.left + rect.width / 2},${rect.top - base.top + rect.height / 2}`,
        ];
      });
      setRoute({ points: points.join(" "), width: base.width, height: base.height });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    return () => observer.disconnect();
  }, [routeKey]);

  const jumpTo = (number: number) =>
    mapRef.current
      ?.querySelector(`[data-node="${number}"]`)
      ?.scrollIntoView({ behavior: "smooth", block: "center" });

  const copy = async (key: string, selection: readonly PlayerPlan[]) => {
    await navigator.clipboard.writeText(
      chatMessage({ title, banned: bannedNames, plans: selection }),
    );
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
    const imageTitle = `${title} Attack`;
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
    const mine = focused !== undefined && attacker?.memberId === focused.memberId;
    const dimmed = focused !== undefined && !mine;
    const global = entry?.defender
      ? hasGlobal({ championId: entry.defender.id, tags: entry.defender.tags }, defenseGlobal)
      : false;
    return (
      <span
        className={cn(
          "block rounded-md transition-opacity",
          dimmed && "opacity-25",
          mine && "ring-accent-ink bg-accent-soft/50 ring-2",
        )}
      >
        <WarMapSlot
          number={number}
          danger={conflict}
          selected={node === number}
          description={
            entry?.defender || attacker
              ? `${entry?.defender ? `defender ${entry.defender.name}` : "no defender"}${attacker ? `, attacked ${attacker.memberName ? `by ${attacker.memberName} ` : ""}with ${attacker.champion.name}` : ""}${conflict ? ", breaks the route" : ""}`
              : undefined
          }
          onClick={() => setNode(number)}
        >
          {(entry?.defender || attacker) && (
            <span className="relative">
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
  const unassigned = 50 - assigned;
  const incomplete = plans.filter((plan) => plan.missingSteps.length > 0).length;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p
          className="text-small text-fg-muted flex flex-wrap items-center gap-x-3"
          aria-live="polite"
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
        <div className="flex flex-wrap gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="sm" disabled={assigned === 0 && withDefender === 0}>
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

      {focused && (
        <div
          aria-label={`Fights of ${exportName({ telegramName: focused.telegramName, memberName: focused.name })}`}
          className="border-line bg-surface flex items-center gap-3 overflow-x-auto rounded-md border p-2 whitespace-nowrap"
        >
          <Button size="sm" aria-label="Show the whole map" onClick={() => setFocus(undefined)}>
            <X aria-hidden />{" "}
            <span className="max-w-32 truncate">
              {exportName({ telegramName: focused.telegramName, memberName: focused.name })}
            </span>
          </Button>
          <span className="text-small text-fg-muted tabular-nums">
            {focused.nodes.length} {focused.nodes.length === 1 ? "fight" : "fights"}
          </span>
          {focused.nodes.length > 0 && (
            <span className="flex items-center gap-1.5">
              <span className="text-small text-fg-muted">Nodes</span>
              {focused.nodes.map((n) => (
                <button
                  key={n.node}
                  type="button"
                  onClick={() => jumpTo(n.node)}
                  className="border-line bg-surface-2 hover:border-accent-ink text-small min-h-9 min-w-10 cursor-pointer rounded-md border px-2 font-semibold tabular-nums"
                >
                  N{n.node}
                </button>
              ))}
            </span>
          )}
          <span className="ml-auto flex items-center gap-1.5">
            <span className="text-small text-fg-muted">To bring</span>
            {focused.champions.map((champion) => (
              <ChampionAvatar key={champion.id} {...champion} className="size-9" />
            ))}
          </span>
        </div>
      )}

      <div className="grid items-start gap-4 xl:grid-cols-[1fr_320px]">
        <div ref={mapRef} className="relative" aria-busy={updating || undefined}>
          <WarMap renderNode={renderNode} />
          {route && (
            <svg
              aria-hidden
              width={route.width}
              height={route.height}
              className="pointer-events-none absolute inset-0 z-[5]"
            >
              <polyline
                points={route.points}
                fill="none"
                stroke="var(--accent-ink)"
                strokeWidth={3}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeOpacity={0.75}
              />
            </svg>
          )}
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
          <p className="text-small text-fg-muted flex items-center justify-between gap-2">
            <span>Players</span>
            {incomplete > 0 && (
              <span className="text-danger tabular-nums">{incomplete} to complete</span>
            )}
          </p>
          <ul className="grid grid-cols-2 gap-2">
            {plans.map((plan) => {
              const problem = plan.overLimit || plan.conflicts.size > 0;
              const missing = plan.missingSteps.length > 0;
              const slots = Math.max(limit, plan.champions.length);
              return (
                <li key={plan.memberId}>
                  <div
                    className={cn(
                      "border-line bg-surface-2/40 flex h-full flex-col gap-1.5 rounded-md border border-l-4 p-2",
                      missing || problem ? "border-l-danger" : "border-l-success",
                      focus === plan.memberId && "border-accent-ink bg-accent-soft",
                    )}
                  >
                    <button
                      type="button"
                      aria-pressed={focus === plan.memberId}
                      onClick={() => setFocus(focus === plan.memberId ? undefined : plan.memberId)}
                      className="flex w-full min-w-0 cursor-pointer flex-col items-start gap-1 text-left"
                    >
                      <span className="text-body-strong w-full truncate">
                        {exportName({ telegramName: plan.telegramName, memberName: plan.name })}
                      </span>
                      <span className="text-caption text-fg-muted w-full truncate tabular-nums">
                        {plan.nodes.length === 0 ? (
                          "No fights yet"
                        ) : (
                          <>
                            {plan.path ? `Path ${plan.path} · ` : "No path · "}
                            {plan.nodes.length} {plan.nodes.length === 1 ? "fight" : "fights"}
                          </>
                        )}
                      </span>
                      {plan.nodes.length > 0 && missing && (
                        <span className="text-caption text-danger w-full truncate">
                          Missing step {plan.missingSteps.join(", ")}
                        </span>
                      )}
                      <span className="flex gap-1" aria-label="Champions to bring">
                        {Array.from({ length: slots }, (_, index) => {
                          const champion = plan.champions[index];
                          return champion ? (
                            <ChampionAvatar key={champion.id} {...champion} className="size-7" />
                          ) : (
                            <span
                              key={`empty-${index}`}
                              aria-label="Champion missing"
                              className="border-fg-muted/60 size-7 rounded-full border-2 border-dashed"
                            />
                          );
                        })}
                      </span>
                    </button>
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
          {members.length === 0 && (
            <p className="text-small text-fg-muted">
              This battlegroup has no members yet. Add them in Admin.
            </p>
          )}
        </section>
      </div>

      {node !== undefined && (
        <WarNodeSheet
          // A fresh panel for every node, so no choice leaks from one to the next.
          key={node}
          warId={warId}
          battlegroup={battlegroup}
          node={node}
          nodes={nodes}
          members={members}
          champions={champions}
          onDefense={onDefense}
          banned={banned}
          immune={immune}
          limit={limit}
          canEdit={canEdit}
          nodeEffects={nodeEffects[node] ?? []}
          defenseGlobal={defenseGlobal}
          attackGlobal={attackGlobal}
          globalIcon={globalIcon}
          onClose={() => setNode(undefined)}
          onSaving={(saving) => setSavedFrom(saving ? nodes : undefined)}
        />
      )}

      {quickFill && (
        <QuickFill
          warId={warId}
          battlegroup={battlegroup}
          nodes={nodes}
          champions={champions}
          onClose={() => setQuickFill(false)}
          onSaving={(saving) => setSavedFrom(saving ? nodes : undefined)}
        />
      )}

      <Dialog open={confirmClear} onOpenChange={setConfirmClear}>
        <DialogContent className="md:w-[min(92vw,440px)]">
          <div className="flex flex-col gap-4 p-5">
            <DialogTitle>Clear battlegroup {battlegroup}?</DialogTitle>
            <DialogDescription>
              The opposing defenders, attackers and notes of its {nodes.length} nodes are removed.
              The other groups are not touched.
            </DialogDescription>
            <div className="flex gap-2">
              <Button
                variant="danger"
                loading={pending}
                onClick={() => {
                  const data = new FormData();
                  data.set("warId", String(warId));
                  data.set("battlegroup", String(battlegroup));
                  startTransition(async () => {
                    const result: DefenseActionState = await clearWarBattlegroup(
                      { ok: false },
                      data,
                    );
                    if (result.ok) setConfirmClear(false);
                  });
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
    </div>
  );
}
