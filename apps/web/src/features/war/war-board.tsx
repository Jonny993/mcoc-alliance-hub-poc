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
  Map as MapIcon,
  Table2,
  Trash2,
  TriangleAlert,
  Video,
} from "lucide-react";
import { useMemo, useState, useTransition } from "react";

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
import { VideoImportDialog } from "./video/video-dialog";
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
  const [confirmClear, setConfirmClear] = useState(false);
  const [importing, setImporting] = useState(false);
  const [copied, setCopied] = useState<string | undefined>();
  const [pending, startTransition] = useTransition();
  /** The nodes as they were when a save started: until new ones arrive the map is stale. */
  const [savedFrom, setSavedFrom] = useState<readonly WarNodeView[] | undefined>();
  const updating = (pending || savedFrom === nodes) && node === undefined && !confirmClear;

  const banned = useMemo(
    () => bannedSet(fixedBanIds, warBanIds, immuneIds),
    [fixedBanIds, warBanIds, immuneIds],
  );
  const immune = useMemo(() => new Set(immuneIds), [immuneIds]);
  const byNode = new Map(nodes.map((n) => [n.node, n]));
  const defenderIds = useMemo(
    () => new Map(nodes.flatMap((n) => (n.defender ? [[n.node, n.defender.id] as const] : []))),
    [nodes],
  );
  const plans = useMemo(() => playerPlans(members, nodes, limit), [members, nodes, limit]);
  const conflictNodes = new Set(plans.flatMap((plan) => [...plan.conflicts]));
  const focused = plans.find((plan) => plan.memberId === focus);
  const bannedNames = [...new Set([...fixedBanIds, ...warBanIds])]
    .map((id) => champions.find((c) => c.id === id)?.name)
    .filter((name): name is string => name !== undefined);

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
    const dimmed = focused !== undefined && attacker?.memberId !== focused.memberId;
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
              ? `${entry?.defender ? `defender ${entry.defender.name}` : "no defender"}${attacker ? `, attacked by ${attacker.memberName} with ${attacker.champion.name}` : ""}${conflict ? ", breaks the route" : ""}`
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
          <Button size="sm" disabled={assigned === 0} onClick={() => void copy("all", plans)}>
            {copied === "all" ? <Check aria-hidden /> : <ClipboardCopy aria-hidden />} Chat message
          </Button>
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
            <Button size="sm" onClick={() => setImporting(true)}>
              <Video aria-hidden /> <span className="max-md:hidden">From </span>video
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

        <section aria-labelledby="players-title" className="flex flex-col gap-2">
          <h2
            id="players-title"
            className="heading text-caption text-fg-muted font-bold tracking-[0.1em] uppercase"
          >
            Players
          </h2>
          <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-1">
            {plans.map((plan) => (
              <li key={plan.memberId}>
                <div
                  className={cn(
                    "border-line bg-surface flex flex-col gap-2 rounded-md border p-2",
                    focus === plan.memberId && "border-accent-ink bg-accent-soft",
                    (plan.overLimit || plan.conflicts.size > 0) && "border-danger",
                  )}
                >
                  <button
                    type="button"
                    aria-pressed={focus === plan.memberId}
                    onClick={() => setFocus(focus === plan.memberId ? undefined : plan.memberId)}
                    className="flex w-full cursor-pointer flex-col items-start gap-1 text-left"
                  >
                    <span className="text-body-strong truncate">
                      {exportName({ telegramName: plan.telegramName, memberName: plan.name })}
                    </span>
                    <span
                      className={cn(
                        "text-caption",
                        plan.nodes.length === 0 ? "text-fg-muted" : "text-fg",
                      )}
                    >
                      {plan.nodes.length === 0
                        ? "No fights yet"
                        : `${plan.path ? `Path ${plan.path} · ` : "No path · "}${plan.nodes.length} ${plan.nodes.length === 1 ? "fight" : "fights"}`}
                    </span>
                    <span className="flex gap-1" aria-label="Champions to bring">
                      {plan.champions.map((champion) => (
                        <ChampionAvatar key={champion.id} {...champion} className="size-8" />
                      ))}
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
                    <>
                      <p className="text-caption text-fg-muted">
                        Nodes:{" "}
                        <span className="text-fg tabular-nums">
                          {plan.nodes.map((n) => n.node).join(", ")}
                        </span>
                      </p>
                      <Button size="sm" onClick={() => void copy(`p${plan.memberId}`, [plan])}>
                        {copied === `p${plan.memberId}` ? (
                          <Check aria-hidden />
                        ) : (
                          <ClipboardCopy aria-hidden />
                        )}{" "}
                        Copy fights
                      </Button>
                    </>
                  )}
                </div>
              </li>
            ))}
            {members.length === 0 && (
              <li className="text-small text-fg-muted">
                This battlegroup has no members yet. Add them in Admin.
              </li>
            )}
          </ul>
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

      {canEdit && (
        <VideoImportDialog
          warId={warId}
          battlegroup={battlegroup}
          champions={champions}
          defenders={defenderIds}
          open={importing}
          onOpenChange={setImporting}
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
