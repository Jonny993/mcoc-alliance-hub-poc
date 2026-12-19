"use client";

import { Button } from "@mcoc/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@mcoc/ui/dialog";
import { cn } from "@mcoc/ui/lib/cn";
import { Check, Download, Trash2, TriangleAlert } from "lucide-react";
import { useState, useTransition } from "react";

import { clearBattlegroup } from "./actions";
import { Avatar } from "./avatar";
import { renderDefenseImage } from "./export-image";
import { classicMap, sectionLabels, type MapSection } from "./layout";
import { GlobalMark } from "./global-mark";
import { NodeSheet } from "./node-sheet";
import { duplicateChampionIds, hasGlobal, uniqueCount } from "./rules";
import type { DefenderView, DefenseMember, GlobalView } from "./types";

function Section({
  section,
  children,
  className,
}: {
  section: MapSection;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      aria-label={sectionLabels[section]}
      className={cn("rounded-card border-line bg-surface/60 border p-3 md:p-4", className)}
    >
      <h3 className="heading text-fg-muted mb-2 text-[11px] font-bold tracking-[0.12em] uppercase">
        {sectionLabels[section]}
      </h3>
      {children}
    </section>
  );
}

/**
 * The defense map of one battlegroup, laid out like the reference app, with the diversity count,
 * the node panel, "Clear" and the image export.
 */
export function DefenseBoard({
  seasonId,
  battlegroup,
  title,
  members,
  defenders,
  canEdit,
  nodeEffects,
  defenseGlobal,
  globalIcon,
}: {
  seasonId: number;
  battlegroup: number;
  /** Heading of the exported image. */
  title: string;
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
  const [confirmExport, setConfirmExport] = useState(false);
  const [exportError, setExportError] = useState<string | undefined>();
  const [pending, startTransition] = useTransition();

  const byNode = new Map(defenders.map((defender) => [defender.node, defender]));
  const duplicates = duplicateChampionIds(defenders);
  const unique = uniqueCount(defenders);
  const hasDuplicates = duplicates.size > 0;

  const exportImage = async () => {
    setExportError(undefined);
    const blob = await renderDefenseImage(title, defenders, duplicates);
    if (!blob) {
      setExportError("The image could not be created. Try again, or reload the page.");
      return;
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `defense-bg${battlegroup}.png`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const cell = (number: number) => {
    const defender = byNode.get(number);
    const duplicate = defender ? duplicates.has(defender.championId) : false;
    const global = defender ? hasGlobal(defender, defenseGlobal) : false;
    return (
      <button
        key={number}
        type="button"
        data-node={number}
        onClick={() => setNode(number)}
        aria-label={
          defender
            ? `Node ${number}, ${defender.name} by ${defender.memberName}${duplicate ? ", duplicate" : ""}${global ? ", has the global" : ""}`
            : `Node ${number}, empty`
        }
        className="hover:bg-surface-2/70 focus-visible:outline-accent-ink flex w-[clamp(34px,9vw,60px)] cursor-pointer flex-col items-center gap-1 rounded-md py-1 focus-visible:outline-2"
      >
        {defender ? (
          <span className="relative">
            <Avatar {...defender} danger={duplicate} className="size-[clamp(30px,8vw,52px)]" />
            {global && (
              <GlobalMark
                src={globalIcon}
                data-global
                className="absolute -bottom-1 -left-1 size-[clamp(18px,4.5vw,26px)] drop-shadow-[0_0_2px_rgba(0,0,0,0.9)]"
              />
            )}
          </span>
        ) : (
          <span
            aria-hidden
            className="border-line size-[clamp(30px,8vw,52px)] rounded-full border-2 border-dashed"
          />
        )}
        <span
          className={cn(
            "text-[11px] leading-none font-semibold tabular-nums",
            duplicate ? "text-danger" : "text-fg-muted",
          )}
        >
          {number}
        </span>
      </button>
    );
  };

  const stepRows = (top: readonly number[], bottom: readonly number[]) => (
    <div className="grid grid-cols-9">
      {top.map((topNode, index) => (
        <div
          key={topNode}
          className={cn(
            "flex flex-col items-center gap-1",
            index % 3 === 0 && index > 0 && "border-line/70 border-l",
          )}
        >
          {cell(topNode)}
          {cell(bottom[index]!)}
        </div>
      ))}
    </div>
  );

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
          <Button
            size="sm"
            disabled={defenders.length === 0}
            onClick={() => (hasDuplicates ? setConfirmExport(true) : void exportImage())}
          >
            <Download aria-hidden /> Export image
          </Button>
          {canEdit && (
            <Button
              size="sm"
              variant="danger"
              disabled={defenders.length === 0}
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

      <div data-defense-map className="flex flex-col gap-3">
        <Section section="boss" className="border-danger/40">
          <div className="flex justify-center">{classicMap.boss.map(cell)}</div>
        </Section>
        <Section section="diamonds">
          <div className="flex flex-col items-center gap-1">
            {classicMap.diamonds.map((row) => (
              <div key={row.join("-")} className="flex gap-[clamp(24px,8vw,72px)]">
                {row.map(cell)}
              </div>
            ))}
          </div>
        </Section>
        <Section section="islands">
          <div className="flex flex-col gap-2">
            <div className="flex justify-center">
              <div className="bg-surface-2/50 flex gap-1 rounded-md px-1">
                {classicMap.islands.centre.map(cell)}
              </div>
            </div>
            <div className="flex justify-between">
              <div className="bg-surface-2/50 flex gap-1 rounded-md px-1">
                {classicMap.islands.left.map(cell)}
              </div>
              <div className="bg-surface-2/50 flex gap-1 rounded-md px-1">
                {classicMap.islands.right.map(cell)}
              </div>
            </div>
          </div>
        </Section>
        <Section section="step2">{stepRows(classicMap.step2.top, classicMap.step2.bottom)}</Section>
        <Section section="step1">{stepRows(classicMap.step1.top, classicMap.step1.bottom)}</Section>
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
        />
      )}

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
                disabled={pending}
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

      <Dialog open={confirmExport} onOpenChange={setConfirmExport}>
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
                  setConfirmExport(false);
                  void exportImage();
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
