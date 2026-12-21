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
import { SearchField } from "@mcoc/ui/input";
import { cn } from "@mcoc/ui/lib/cn";
import { Sheet, SheetClose, SheetContent, SheetTitle } from "@mcoc/ui/sheet";
import { ChevronLeft, ChevronRight, Eraser, Save, TriangleAlert, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";

import { saveWarDefenders } from "./actions";
import {
  changedPicks,
  duplicateIds,
  nextNode,
  recentIds,
  searchByName,
  NODE_ORDER,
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
 * The part of the page that is really visible. On iPhone the keyboard shrinks the visual viewport
 * and iOS scrolls it, so a fixed sheet sized to the layout viewport ends up partly off screen.
 */
function useVisibleArea(): { top: number; height: number } | undefined {
  const [area, setArea] = useState<{ top: number; height: number }>();
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const update = () => setArea({ top: viewport.offsetTop, height: viewport.height });
    update();
    viewport.addEventListener("resize", update);
    viewport.addEventListener("scroll", update);
    return () => {
      viewport.removeEventListener("resize", update);
      viewport.removeEventListener("scroll", update);
    };
  }, []);
  return area;
}

/**
 * Freezes the page behind the sheet. Radix blocks wheel scrolling, but on iOS a drag on a part of
 * the sheet that does not scroll still moves the page under it, especially with the keyboard open.
 */
function useFrozenPage() {
  useEffect(() => {
    const { body } = document;
    const scrollY = window.scrollY;
    const frozen = {
      position: "fixed",
      top: `-${scrollY}px`,
      width: "100%",
      overflow: "hidden",
    } as const;
    const before = Object.fromEntries(
      Object.keys(frozen).map((name) => [name, body.style.getPropertyValue(name)]),
    );
    // "important" because the scroll lock of the dialog sets `position: relative !important`.
    for (const [name, value] of Object.entries(frozen)) {
      body.style.setProperty(name, value, "important");
    }
    return () => {
      for (const [name, value] of Object.entries(before)) {
        if (value) body.style.setProperty(name, value);
        else body.style.removeProperty(name);
      }
      window.scrollTo({ left: 0, top: scrollY, behavior: "instant" });
    };
  }, []);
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
  onClose,
  onSaving,
}: {
  warId: number;
  battlegroup: number;
  nodes: readonly WarNodeView[];
  champions: readonly ChampionLite[];
  onClose: () => void;
  onSaving?: (saving: boolean) => void;
}) {
  const draftKey = `quick-fill:${warId}:${battlegroup}`;
  const saved = useMemo(
    () => Object.fromEntries(nodes.flatMap((n) => (n.defender ? [[n.node, n.defender.id]] : []))),
    [nodes],
  ) as Record<number, number | undefined>;
  const byId = useMemo(() => new Map(champions.map((c) => [c.id, c])), [champions]);

  const [draft] = useState(() => readDraft(draftKey));
  const [picks, setPicks] = useState<Picks>(draft.picks);
  const [order, setOrder] = useState<number[]>(draft.order);
  const [node, setNode] = useState(1);
  const [query, setQuery] = useState("");
  /** The result highlighted for the keyboard: arrow keys move it, Enter picks it. */
  const [active, setActive] = useState(0);
  const [asking, setAsking] = useState(false);
  const [message, setMessage] = useState<string | undefined>();
  const [pending, startTransition] = useTransition();
  const area = useVisibleArea();
  useFrozenPage();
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
  }, [node]);

  const matches = useMemo(() => searchByName(champions, query, MAX_RESULTS), [champions, query]);
  const recent = recentIds(order)
    .map((id) => byId.get(id))
    .filter((c): c is ChampionLite => c !== undefined);

  useEffect(() => {
    document.getElementById(`quick-fill-option-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [active, matches]);

  const pick = (champion: ChampionLite) => {
    const next = { ...picks, [node]: champion.id };
    setPicks(next);
    setOrder([...order, champion.id]);
    setQuery("");
    setActive(0);
    setNode(nextNode(node, (n) => (n === node ? true : (n in next ? next[n] : saved[n]) != null)));
    input.current?.focus();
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
      <Sheet open onOpenChange={(open) => !open && requestClose()}>
        <SheetContent
          side="right"
          showClose={false}
          className="w-full gap-2 overscroll-none p-0 md:w-[480px]"
          style={area ? { top: area.top, bottom: "auto", height: area.height } : undefined}
        >
          <div className="flex shrink-0 items-center gap-3 pt-[calc(env(safe-area-inset-top)+1.25rem)] pr-2 pl-4">
            <SheetTitle className="min-w-0 flex-1 truncate pr-0">
              Quick fill · BG{battlegroup}
            </SheetTitle>
            <span className="text-small text-fg-muted tabular-nums" aria-live="polite">
              {filledCount}/50
            </span>
            <SheetClose
              aria-label="Close"
              className="rounded-pill text-fg-muted hover:bg-surface-2 hover:text-fg inline-flex size-11 shrink-0 cursor-pointer items-center justify-center"
            >
              <X aria-hidden className="size-5" />
            </SheetClose>
          </div>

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

          <div className="border-line mx-4 flex shrink-0 items-center gap-3 rounded-md border p-2">
            {current ? (
              <ChampionAvatar
                {...current}
                danger={duplicates.has(current.id)}
                className="size-12"
              />
            ) : (
              <span
                aria-hidden
                className="border-fg-muted/60 size-12 shrink-0 rounded-full border-2 border-dashed"
              />
            )}
            <div className="min-w-0 flex-1">
              <p className="text-caption text-fg-muted">Node {node}</p>
              <p className={cn("text-body-strong truncate", !current && "text-fg-muted")}>
                {current?.name ?? "Empty"}
              </p>
              {current && duplicates.has(current.id) && (
                <p className="text-caption text-danger flex items-center gap-1">
                  <TriangleAlert aria-hidden className="size-3.5" /> Already on another node
                </p>
              )}
            </div>
            <Button size="sm" aria-label="Clear node" disabled={!current} onClick={clearNode}>
              <Eraser aria-hidden />
            </Button>
          </div>

          <div className="shrink-0 px-4">
            <SearchField
              ref={input}
              autoFocus
              aria-label="Search the opposing defender"
              placeholder="Type the champion name"
              autoComplete="off"
              autoCorrect="off"
              enterKeyHint="done"
              value={query}
              role="combobox"
              aria-expanded={matches.length > 0}
              aria-controls="quick-fill-results"
              aria-activedescendant={matches.length > 0 ? `quick-fill-option-${active}` : undefined}
              onChange={(event) => {
                setQuery(event.target.value);
                setActive(0);
              }}
              onKeyDown={(event) => {
                if (matches.length === 0) return;
                if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                  event.preventDefault();
                  const step = event.key === "ArrowDown" ? 1 : -1;
                  setActive(Math.min(Math.max(active + step, 0), matches.length - 1));
                } else if (event.key === "Enter") {
                  event.preventDefault();
                  const champion = matches[active] ?? matches[0];
                  if (champion) pick(champion);
                }
              }}
              className="[&_input]:text-[16px]"
            />
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4">
            {matches.length > 0 ? (
              <ul
                id="quick-fill-results"
                role="listbox"
                aria-label="Results"
                className="flex flex-col"
              >
                {matches.map((champion, index) => (
                  <li key={champion.id} role="presentation">
                    <button
                      type="button"
                      role="option"
                      id={`quick-fill-option-${index}`}
                      aria-selected={index === active}
                      tabIndex={-1}
                      onClick={() => pick(champion)}
                      className={cn(
                        "hover:bg-surface-2 text-body flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-md px-2 text-left",
                        index === active && "bg-surface-2",
                      )}
                    >
                      <ChampionAvatar {...champion} className="size-9" />
                      <span className="min-w-0 flex-1 truncate">{champion.name}</span>
                      <span className="text-caption text-fg-muted capitalize">
                        {champion.championClass}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : query.trim() !== "" ? (
              <p className="text-small text-fg-muted py-3">No champion found.</p>
            ) : (
              recent.length > 0 && (
                <div className="flex flex-col gap-1 py-1">
                  <p className="text-caption text-fg-muted">Recent</p>
                  <ul className="flex flex-wrap gap-2">
                    {recent.map((champion) => (
                      <li key={champion.id}>
                        <button
                          type="button"
                          aria-label={champion.name}
                          onClick={() => pick(champion)}
                          className="flex size-12 cursor-pointer items-center justify-center"
                        >
                          <ChampionAvatar {...champion} className="size-11" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )
            )}
          </div>

          {message && (
            <p role="alert" className="text-small text-danger px-4">
              {message}
            </p>
          )}

          <div className="border-line flex shrink-0 gap-2 border-t px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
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
          </div>
        </SheetContent>
      </Sheet>

      <Dialog open={asking} onOpenChange={setAsking}>
        <DialogContent className="md:w-[min(92vw,440px)]">
          <div className="flex flex-col gap-4 p-5">
            <DialogTitle>Discard the changes?</DialogTitle>
            <DialogDescription>
              {changes.length} {changes.length === 1 ? "node was" : "nodes were"} changed and not
              saved.
            </DialogDescription>
            <div className="flex gap-2">
              <Button
                variant="danger"
                onClick={() => {
                  try {
                    window.localStorage.removeItem(draftKey);
                  } catch {
                    // Nothing to remove.
                  }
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
    </>
  );
}
