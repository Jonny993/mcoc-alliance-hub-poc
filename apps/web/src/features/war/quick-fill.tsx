"use client";

import { Button } from "@mcoc/ui/button";
import { ChampionAvatar } from "@mcoc/ui/champion-avatar";
import { ChampionSearch } from "@mcoc/ui/champion-search";
import { searchByName } from "@mcoc/ui/lib/champion-match";
import { championClassLabels } from "@mcoc/ui/champion-card";
import { ConfirmDialog } from "@mcoc/ui/confirm-dialog";
import { cn } from "@mcoc/ui/lib/cn";
import { Panel, PanelBody, PanelFooter, PanelHeader } from "@mcoc/ui/panel";
import { ChevronLeft, ChevronRight, CircleHelp, Eraser, Save, TriangleAlert } from "lucide-react";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";

import { QuickFillGuide } from "@/features/guide/quick-fill-guide";

import { saveWarDefenders } from "./actions";
import {
  changedPicks,
  duplicateIds,
  nextNode,
  recentIds,
  NODE_ORDER,
  firstEmptyNode,
  stepNode,
  type Picks,
} from "./quick-fill-rules";
import type { ChampionLite, WarNodeView } from "./types";

const NODES = NODE_ORDER;
const MAX_RESULTS = 30;

interface Draft {
  picks: Record<number, number | null>;
  order: number[];
}

function readDraft(key: string): Draft {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw) as Draft;
      if (parsed && typeof parsed.picks === "object" && Array.isArray(parsed.order)) return parsed;
    }
  } catch {
    // A broken draft is the same as none.
  }
  return { picks: {}, order: [] };
}

/**
 * Quick fill of the opposing defenders of one battlegroup, made for a phone: one search field with
 * the keyboard open, large rows to tap, and the next node comes up after every pick. Nothing is
 * written until "Save"; the draft is kept in this browser meanwhile.
 */
export function QuickFill({
  warId,
  battlegroup,
  nodes,
  champions,
  guideSeen,
  guideImageUrls,
  onGuideDone,
  onClose,
  onSaving,
}: {
  warId: number;
  battlegroup: number;
  nodes: readonly WarNodeView[];
  champions: readonly ChampionLite[];
  /** The guide was dismissed before: go straight to the search. */
  guideSeen: boolean;
  guideImageUrls: Readonly<Record<string, string>>;
  onGuideDone: () => void;
  onClose: () => void;
  onSaving?: (saving: boolean) => void;
}) {
  const [showingGuide, setShowingGuide] = useState(!guideSeen);
  const draftKey = `quick-fill:${warId}:${battlegroup}`;
  const saved = useMemo(
    () => Object.fromEntries(nodes.flatMap((n) => (n.defender ? [[n.node, n.defender.id]] : []))),
    [nodes],
  ) as Record<number, number | undefined>;
  const byId = useMemo(() => new Map(champions.map((c) => [c.id, c])), [champions]);

  const [draft] = useState(() => readDraft(draftKey));
  const [picks, setPicks] = useState<Picks>(draft.picks);
  const [order, setOrder] = useState<number[]>(draft.order);
  const [node, setNode] = useState(() =>
    firstEmptyNode((n) => (n in draft.picks ? draft.picks[n] : saved[n]) != null),
  );
  const [query, setQuery] = useState("");
  const [asking, setAsking] = useState(false);
  const [message, setMessage] = useState<string | undefined>();
  const [pending, startTransition] = useTransition();
  // While a name is typed the keyboard leaves little room: the node strip and card give way.
  const compact = query.trim() !== "";
  const input = useRef<HTMLInputElement>(null);
  const strip = useRef<HTMLUListElement>(null);

  const championAt = (n: number): number | undefined =>
    n in picks ? (picks[n] ?? undefined) : saved[n];
  const effective: Picks = Object.fromEntries(NODES.map((n) => [n, championAt(n) ?? null]));
  const duplicates = duplicateIds(effective);
  const changes = changedPicks(picks, saved);
  const filledCount = NODES.filter((n) => championAt(n) !== undefined).length;
  const current = championAt(node) === undefined ? undefined : byId.get(championAt(node)!);

  // Keep the draft in this browser, so a dropped connection or a closed tab does not lose it.
  useEffect(() => {
    try {
      if (Object.keys(picks).length === 0) window.localStorage.removeItem(draftKey);
      else window.localStorage.setItem(draftKey, JSON.stringify({ picks, order }));
    } catch {
      // Storage may be unavailable (private mode): the draft just lives in memory.
    }
  }, [picks, order, draftKey]);

  useEffect(() => {
    strip.current
      ?.querySelector<HTMLElement>(`[data-node="${node}"]`)
      ?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [node, compact]);

  const matches = useMemo(
    () => searchByName(champions, query, (champion) => champion.name, MAX_RESULTS),
    [champions, query],
  );
  const recent = recentIds(order)
    .map((id) => byId.get(id))
    .filter((c): c is ChampionLite => c !== undefined);

  const pick = (champion: ChampionLite) => {
    const next = { ...picks, [node]: champion.id };
    setPicks(next);
    setOrder([...order, champion.id]);
    setNode(nextNode(node, (n) => (n === node ? true : (n in next ? next[n] : saved[n]) != null)));
  };

  const clearNode = () => {
    setPicks({ ...picks, [node]: null });
    setQuery("");
    input.current?.focus();
  };

  const requestClose = () => (changes.length > 0 ? setAsking(true) : onClose());

  const save = () => {
    if (changes.length === 0) return onClose();
    const data = new FormData();
    data.set("warId", String(warId));
    data.set("battlegroup", String(battlegroup));
    data.set("picks", JSON.stringify(changes));
    onSaving?.(true);
    startTransition(async () => {
      const result = await saveWarDefenders({ ok: false }, data);
      if (result.ok) {
        try {
          window.localStorage.removeItem(draftKey);
        } catch {
          // Nothing to remove.
        }
        onClose();
      } else {
        onSaving?.(false);
        setMessage(result.message);
      }
    });
  };

  return (
    <>
      <Panel onClose={requestClose}>
        <PanelHeader
          title={showingGuide ? "How quick fill works" : `Quick fill · BG${battlegroup}`}
          aside={
            showingGuide ? undefined : (
              <>
                {filledCount}/50
                <Button
                  size="icon"
                  aria-label="How quick fill works"
                  title="How quick fill works"
                  onClick={() => setShowingGuide(true)}
                >
                  <CircleHelp aria-hidden />
                </Button>
              </>
            )
          }
        />

        {showingGuide ? (
          <div className="flex min-h-0 flex-1 flex-col px-4 pb-4">
            <QuickFillGuide
              imageUrls={guideImageUrls}
              onDone={() => {
                setShowingGuide(false);
                onGuideDone();
              }}
            />
          </div>
        ) : (
          <>
            {!compact && (
              <ul
                ref={strip}
                aria-label="Nodes"
                className="flex shrink-0 gap-2 overflow-x-auto overscroll-x-contain px-4 py-1.5"
              >
                {NODES.map((n) => {
                  const id = championAt(n);
                  const dup = id !== undefined && duplicates.has(id);
                  return (
                    <li key={n} data-node={n}>
                      <button
                        type="button"
                        aria-label={`Node ${n}${id === undefined ? ", empty" : `, ${byId.get(id)?.name ?? ""}`}`}
                        aria-current={n === node ? "step" : undefined}
                        onClick={() => {
                          setNode(n);
                          setQuery("");
                          input.current?.focus();
                        }}
                        className={cn(
                          "text-caption flex size-11 cursor-pointer items-center justify-center rounded-full border font-semibold tabular-nums",
                          id === undefined
                            ? "border-line text-fg-muted"
                            : dup
                              ? "border-danger bg-danger/20 text-danger"
                              : "border-accent-ink bg-accent-soft text-fg",
                          n === node && "ring-accent-ink ring-2",
                        )}
                      >
                        {n}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}

            <div
              className={cn(
                "border-line mx-4 flex shrink-0 items-center rounded-md border",
                // While searching, the card shrinks to one line: the keyboard leaves little room.
                compact ? "gap-2 px-2 py-1" : "gap-3 p-2",
              )}
            >
              {current ? (
                <ChampionAvatar
                  {...current}
                  danger={duplicates.has(current.id)}
                  className={compact ? "size-8" : "size-12"}
                />
              ) : (
                <span
                  aria-hidden
                  className={cn(
                    "border-fg-muted/60 shrink-0 rounded-full border-2 border-dashed",
                    compact ? "size-8" : "size-12",
                  )}
                />
              )}
              <div className="min-w-0 flex-1">
                <p
                  className={cn(
                    "flex items-baseline gap-1.5",
                    compact ? "text-small" : "text-caption flex-col gap-0",
                  )}
                >
                  <span className="text-fg-muted shrink-0 text-[length:inherit]">Node {node}</span>
                  {compact && <span aria-hidden>·</span>}
                  <span
                    className={cn(
                      "text-body-strong min-w-0 truncate",
                      !current && "text-fg-muted",
                      compact && "text-small font-semibold",
                    )}
                  >
                    {current?.name ?? "Empty"}
                  </span>
                </p>
                {current && duplicates.has(current.id) && !compact && (
                  <p className="text-caption text-danger flex items-center gap-1">
                    <TriangleAlert aria-hidden className="size-3.5" /> Already on another node
                  </p>
                )}
              </div>
              {current && duplicates.has(current.id) && compact && (
                <TriangleAlert
                  aria-label="Already on another node"
                  className="text-danger size-4"
                />
              )}
              <Button size="sm" aria-label="Clear node" disabled={!current} onClick={clearNode}>
                <Eraser aria-hidden />
              </Button>
            </div>

            <PanelBody>
              <ChampionSearch
                label="Search the opposing defender"
                placeholder="Type the champion name"
                listLabel="Results"
                inputRef={input}
                autoFocus
                keepFocus
                query={query}
                onQueryChange={setQuery}
                results={matches}
                resultKey={(champion) => champion.id}
                row={(champion) => ({
                  champion,
                  detail: championClassLabels[champion.championClass],
                })}
                onPick={pick}
                empty="No champion found."
                idle={
                  recent.length > 0 && (
                    <div className="flex flex-col gap-1 py-1">
                      <p className="text-caption text-fg-muted">Recent</p>
                      <ul className="flex flex-wrap gap-2">
                        {recent.map((champion) => (
                          <li key={champion.id}>
                            <button
                              type="button"
                              aria-label={champion.name}
                              onClick={() => {
                                pick(champion);
                                input.current?.focus();
                              }}
                              className="flex size-12 cursor-pointer items-center justify-center"
                            >
                              <ChampionAvatar {...champion} className="size-11" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )
                }
              />
            </PanelBody>

            <PanelFooter
              message={
                message && (
                  <p role="alert" className="text-small text-danger">
                    {message}
                  </p>
                )
              }
            >
              <Button
                aria-label="Previous node"
                disabled={node === NODES[0]}
                onClick={() => setNode(stepNode(node, -1))}
              >
                <ChevronLeft aria-hidden />
              </Button>
              <Button
                aria-label="Next node"
                disabled={node === NODES[NODES.length - 1]}
                onClick={() => setNode(stepNode(node, 1))}
              >
                <ChevronRight aria-hidden />
              </Button>
              <Button className="flex-1" variant="primary" loading={pending} onClick={save}>
                <Save aria-hidden /> Save BG{battlegroup}
                {changes.length > 0 && <span className="tabular-nums"> ({changes.length})</span>}
              </Button>
            </PanelFooter>
          </>
        )}
      </Panel>

      <ConfirmDialog
        open={asking}
        onOpenChange={setAsking}
        title="Discard the changes?"
        description={`${changes.length} ${changes.length === 1 ? "node was" : "nodes were"} changed and not saved.`}
        confirmLabel="Discard"
        cancelLabel="Keep editing"
        onConfirm={() => {
          try {
            window.localStorage.removeItem(draftKey);
          } catch {
            // Nothing to remove.
          }
          onClose();
        }}
      />
    </>
  );
}
