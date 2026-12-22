"use client";

import { Button } from "@mcoc/ui/button";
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
import { cn } from "@mcoc/ui/lib/cn";
import { WarMap, WarMapSlot } from "@mcoc/ui/war-map";
import {
  Check,
  ChevronDown,
  Download,
  Map as MapIcon,
  Shuffle,
  Table2,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import { useState, useTransition } from "react";

import { Loader } from "@mcoc/ui/loader";

import { appLoaderVariant } from "@/lib/brand";

import { autoFillBattlegroup, clearBattlegroup, type DefenseActionState } from "./actions";
import { ChampionAvatar } from "@mcoc/ui/champion-avatar";
import { renderAssignmentsImage, renderDefenseImage } from "./export-image";
import { GlobalMark } from "@mcoc/ui/global-mark";
import { NodeSheet } from "./node-sheet";
import { duplicateChampionIds, hasGlobal, uniqueCount } from "./rules";
import { exportFileName, exportTitle } from "./export-names";
import type { DefenderView, DefenseMember, GlobalView, SeasonView } from "./types";

type ExportKind = "map" | "players";

/**
 * The defense map of one battlegroup, laid out like the reference app, with the diversity count,
 * the node panel, "Clear" and the image export.
 */
export function DefenseBoard({
  seasonId,
  battlegroup,
  allianceName,
  season,
  members,
  defenders,
  canEdit,
  nodeEffects,
  defenseGlobal,
  globalIcon,
}: {
  seasonId: number;
  battlegroup: number;
  /** Shown on the exported images and in their file names. */
  allianceName: string;
  season: SeasonView;
  members: readonly DefenseMember[];
  defenders: readonly DefenderView[];
  canEdit: boolean;
  /** Effects of every node of the season's tier. */
  nodeEffects: Record<number, readonly { title: string; effect: string }[]>;
  defenseGlobal: GlobalView | undefined;
  /** URL of the original "global" marker. */
  globalIcon: string;
}) {
  const [node, setNode] = useState<number | undefined>();
  const [confirmClear, setConfirmClear] = useState(false);
  const [confirmFill, setConfirmFill] = useState(false);
  const [fillResult, setFillResult] = useState<DefenseActionState | undefined>();
  /** The export waiting for the "duplicates" confirmation. */
  const [confirmExport, setConfirmExport] = useState<ExportKind | undefined>();
  const [exportError, setExportError] = useState<string | undefined>();
  const [pending, startTransition] = useTransition();
  /** The defenders as they were when a placement was saved: until new ones arrive the map is stale. */
  const [savedFrom, setSavedFrom] = useState<readonly DefenderView[] | undefined>();
  const awaitingMap = savedFrom === defenders;
  /** The overlay waits until the side panel and the confirm dialogs are closed. */
  const updating = (pending || awaitingMap) && node === undefined && !confirmFill && !confirmClear;

  const byNode = new Map(defenders.map((defender) => [defender.node, defender]));
  const duplicates = duplicateChampionIds(defenders);
  const unique = uniqueCount(defenders);
  const hasDuplicates = duplicates.size > 0;

  const exportImage = async (kind: ExportKind) => {
    setExportError(undefined);
    const title = exportTitle(allianceName, season, battlegroup);
    const options = {
      globalIcon,
      hasGlobal: (defender: DefenderView) => hasGlobal(defender, defenseGlobal),
    };
    const blob =
      kind === "map"
        ? await renderDefenseImage(title, defenders, duplicates, options)
        : await renderAssignmentsImage(title, defenders, duplicates, options);
    if (!blob) {
      setExportError("The image could not be created. Try again, or reload the page.");
      return;
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = exportFileName(allianceName, battlegroup, kind, new Date());
    link.click();
    URL.revokeObjectURL(url);
  };
  const requestExport = (kind: ExportKind) =>
    hasDuplicates ? setConfirmExport(kind) : void exportImage(kind);

  const renderNode = (number: number) => {
    const defender = byNode.get(number);
    const duplicate = defender ? duplicates.has(defender.championId) : false;
    const global = defender ? hasGlobal(defender, defenseGlobal) : false;
    return (
      <WarMapSlot
        number={number}
        description={
          defender
            ? `${defender.name} by ${defender.memberName}${duplicate ? ", duplicate" : ""}${global ? ", has the global" : ""}`
            : undefined
        }
        danger={duplicate}
        onClick={() => setNode(number)}
      >
        {defender && (
          <span className="relative">
            <ChampionAvatar
              {...defender}
              danger={duplicate}
              className="size-[clamp(30px,8vw,52px)]"
            />
            {global && (
              <GlobalMark
                src={globalIcon}
                data-global
                className="absolute -bottom-1 -left-1 size-[clamp(18px,4.5vw,26px)] drop-shadow-[0_0_2px_rgba(0,0,0,0.9)]"
              />
            )}
          </span>
        )}
      </WarMapSlot>
    );
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-small flex items-center gap-2" aria-live="polite">
          <span className="text-fg-muted">Diversity</span>
          <span
            data-diversity
            className={cn(
              "font-semibold tabular-nums",
              hasDuplicates ? "text-danger" : unique === 50 ? "text-class-science" : "text-fg",
            )}
          >
            {unique}/50 unique
          </span>
          {hasDuplicates && (
            <span className="text-danger flex items-center gap-1">
              <TriangleAlert aria-hidden className="size-4" />
              {duplicates.size} duplicated {duplicates.size === 1 ? "champion" : "champions"}
            </span>
          )}
        </p>
        <div className="flex flex-wrap gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="sm" disabled={defenders.length === 0}>
                <Download aria-hidden /> Export<span className="max-md:hidden"> image</span>{" "}
                <ChevronDown aria-hidden />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => requestExport("map")}>
                <MapIcon aria-hidden size={16} /> Map
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => requestExport("players")}>
                <Table2 aria-hidden size={16} /> Players and assignments
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          {canEdit && (
            <Button
              size="sm"
              aria-label="Auto-fill"
              className="whitespace-nowrap"
              disabled={defenders.length >= 50}
              onClick={() => setConfirmFill(true)}
            >
              <Shuffle aria-hidden /> <span className="max-md:hidden">Auto-fill</span>
            </Button>
          )}
          {canEdit && (
            <Button
              size="sm"
              variant="danger"
              disabled={defenders.length === 0}
              onClick={() => setConfirmClear(true)}
            >
              <Trash2 aria-hidden /> Clear<span className="max-md:hidden"> BG{battlegroup}</span>
            </Button>
          )}
        </div>
      </div>
      {fillResult && (
        <p
          role={fillResult.ok ? "status" : "alert"}
          className={cn("text-small", fillResult.ok ? "text-fg-muted" : "text-danger")}
        >
          {fillResult.message ?? ""}
        </p>
      )}
      {exportError && (
        <p role="alert" className="text-small text-danger">
          {exportError}
        </p>
      )}

      <div className="relative" aria-busy={updating || undefined}>
        <WarMap renderNode={renderNode} />
        {updating && (
          <div className="bg-bg/70 rounded-card absolute inset-0 z-10">
            {/* Stays where the page loader sits: a bit above the middle of the screen. */}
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

      {node !== undefined && (
        <NodeSheet
          // A fresh panel for every node, so no choice leaks from one to the next.
          key={node}
          seasonId={seasonId}
          nodeEffects={nodeEffects[node] ?? []}
          defenseGlobal={defenseGlobal}
          globalIcon={globalIcon}
          battlegroup={battlegroup}
          node={node}
          members={members}
          defenders={defenders}
          canEdit={canEdit}
          onClose={() => setNode(undefined)}
          onSaving={(saving) => setSavedFrom(saving ? defenders : undefined)}
        />
      )}

      <Dialog open={confirmFill} onOpenChange={setConfirmFill}>
        <DialogContent className="md:w-[min(92vw,440px)]">
          <div className="flex flex-col gap-4 p-5">
            <DialogTitle>Fill battlegroup {battlegroup} at random?</DialogTitle>
            <DialogDescription>
              The {50 - defenders.length} empty nodes get random defenders: each player goes up to
              five, only with champions not already on the map. The {defenders.length} defenders
              already placed stay where they are.
            </DialogDescription>
            <div className="flex gap-2">
              <Button
                variant="primary"
                loading={pending}
                onClick={() => {
                  const data = new FormData();
                  data.set("seasonId", String(seasonId));
                  data.set("battlegroup", String(battlegroup));
                  startTransition(async () => {
                    setFillResult(await autoFillBattlegroup({ ok: false }, data));
                    setConfirmFill(false);
                  });
                }}
              >
                <Shuffle aria-hidden /> Fill
              </Button>
              <DialogClose asChild>
                <Button>Cancel</Button>
              </DialogClose>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={confirmClear} onOpenChange={setConfirmClear}>
        <DialogContent className="md:w-[min(92vw,440px)]">
          <div className="flex flex-col gap-4 p-5">
            <DialogTitle>Clear battlegroup {battlegroup}?</DialogTitle>
            <DialogDescription>
              All {defenders.length} defenders of battlegroup {battlegroup} will be removed from the
              map. The other groups are not touched.
            </DialogDescription>
            <div className="flex gap-2">
              <Button
                variant="danger"
                loading={pending}
                onClick={() => {
                  const data = new FormData();
                  data.set("seasonId", String(seasonId));
                  data.set("battlegroup", String(battlegroup));
                  startTransition(async () => {
                    await clearBattlegroup({ ok: false }, data);
                    setConfirmClear(false);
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

      <Dialog
        open={confirmExport !== undefined}
        onOpenChange={(open) => !open && setConfirmExport(undefined)}
      >
        <DialogContent className="md:w-[min(92vw,440px)]">
          <div className="flex flex-col gap-4 p-5">
            <DialogTitle className="text-danger">Export with duplicates?</DialogTitle>
            <DialogDescription>
              Battlegroup {battlegroup} has {duplicates.size} duplicated{" "}
              {duplicates.size === 1 ? "champion" : "champions"}, shown with a red ring. Fifty
              unique defenders earn full participation points.
            </DialogDescription>
            <div className="flex gap-2">
              <Button
                variant="danger"
                onClick={() => {
                  const kind = confirmExport;
                  setConfirmExport(undefined);
                  if (kind) void exportImage(kind);
                }}
              >
                <Check aria-hidden /> Export anyway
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
