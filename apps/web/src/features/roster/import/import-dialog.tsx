"use client";

import { Button } from "@mcoc/ui/button";
import { championClassLabels, championInitials } from "@mcoc/ui/champion-card";
import { ChampionPortrait } from "@mcoc/ui/champion-portrait";
import { cn } from "@mcoc/ui/lib/cn";
import { ConfirmDialog } from "@mcoc/ui/confirm-dialog";
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogForm,
  DialogHeader,
  DialogTitle,
} from "@mcoc/ui/dialog";
import { Spinner } from "@mcoc/ui/loader";
import { ProgressBar } from "@mcoc/ui/progress-bar";
import { Input, NativeSelect } from "@mcoc/ui/input";
import { CircleHelp, Eye, ImagePlus, TriangleAlert, X } from "lucide-react";
import { useActionState, useEffect, useMemo, useRef, useState } from "react";

import type { AscensionLimits } from "@/features/game/limits";
import { BattleDeckTutorial } from "@/features/guide/battle-deck-tutorial";

import { importRosterEntries, type ImportActionState } from "../actions";
import { ChampionPicker } from "../champion-picker";
import {
  ascensionLabel,
  ascensionOptionsFor,
  maxAscensionFor,
  maxRankFor,
  maxSignatureFor,
  normalizeSignature,
  rankOptionsFor,
  starOptionsFor,
} from "../schema";
import type { ChampionOption } from "../types";
import {
  ImportError,
  importFromScreenshots,
  prepareImport,
  releaseImport,
  type ImportStatus,
} from "./browser";
import {
  duplicateKeys,
  orderByAttention,
  rowProblem,
  screenshotReport,
  summarize,
  type ScreenshotReport,
  toReviewRows,
  type ReviewRow,
} from "./review";

type Step =
  | { kind: "pick"; error?: string }
  | { kind: "reading"; status: ImportStatus | undefined }
  | { kind: "review" }
  | { kind: "done"; created: number; updated: number };

function statusText(status: ImportStatus | undefined): {
  text: string;
  value: number;
  max: number;
} {
  if (!status) return { text: "Starting…", value: 0, max: 1 };
  if (status.phase === "portraits") {
    return { text: "Loading champion portraits…", value: status.done, max: status.total };
  }
  if (status.phase === "engine") return { text: "Preparing the text reader…", value: 0, max: 1 };
  return {
    text: `Reading screenshot ${status.file} of ${status.files}…`,
    value: (status.file - 1) * 1000 + (status.done / Math.max(1, status.total)) * 1000,
    max: status.files * 1000,
  };
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="text-caption text-fg-muted flex min-w-0 flex-col gap-1">
      {label}
      {children}
    </label>
  );
}

function ReviewRowView({
  row,
  champions,
  problem,
  existing,
  ascensionLimits,
  onChange,
  onDrop,
}: {
  ascensionLimits: AscensionLimits;
  row: ReviewRow;
  champions: readonly ChampionOption[];
  /** Something that stops this card from being imported: shown in red. */
  problem: string | undefined;
  existing: boolean;
  onChange: (change: Partial<ReviewRow>) => void;
  onDrop: () => void;
}) {
  const [picking, setPicking] = useState(false);
  const champion = champions.find((c) => c.id === row.championId);
  const alternatives = row.alternatives
    .map((id) => champions.find((c) => c.id === id))
    .filter((c): c is ChampionOption => Boolean(c));
  const starChoices = starOptionsFor(champion?.maxRarity ?? null);
  const ascensionChoices = ascensionOptionsFor(row.stars, ascensionLimits);
  const signatureMax = maxSignatureFor(row.stars);

  const setStars = (stars: number) =>
    onChange({
      stars,
      rank: Math.min(row.rank, maxRankFor(stars)),
      signature: Math.min(row.signature, maxSignatureFor(stars)),
      ascension: Math.min(row.ascension, maxAscensionFor(stars, ascensionLimits)),
    });

  // Red: must be fixed (or dropped) before importing. Violet: read with some doubt, worth a look.
  const tone = problem
    ? "border-danger bg-danger/5"
    : row.notes.length > 0
      ? "border-accent-ink"
      : "border-line";
  return (
    <li className={`rounded-card bg-surface flex flex-col gap-3 border p-3 ${tone}`}>
      <div className="flex items-center gap-3">
        {row.picture && (
          // eslint-disable-next-line @next/next/no-img-element -- a data URL made in the browser
          <img
            src={row.picture}
            alt="The card as it appears in your screenshot"
            title="From your screenshot"
            className="border-line h-14 w-auto max-w-[40%] shrink-0 rounded-md border object-cover"
          />
        )}
        <div
          className="relative flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-md border-2 border-[var(--cls)]"
          style={
            {
              "--cls": champion ? `var(--class-${champion.championClass})` : "var(--line)",
              background: "var(--surface-2)",
            } as React.CSSProperties
          }
        >
          {champion && (
            <>
              <span aria-hidden className="heading text-card-heading text-[var(--cls)] normal-case">
                {championInitials(champion.name)}
              </span>
              <ChampionPortrait
                src={champion.portraitUrl}
                fallbackSrc={champion.imageUrl}
                className="absolute inset-0 size-full object-contain"
              />
            </>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-body-strong truncate">{champion?.name ?? "Unknown champion"}</p>
          <p className="text-caption text-fg-muted truncate">
            {champion ? championClassLabels[champion.championClass] : "Pick the champion"}
            {existing ? " · in your roster" : ""}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {alternatives.map((alt) => (
          <Button key={alt.id} size="sm" onClick={() => onChange({ championId: alt.id })}>
            {alt.name}?
          </Button>
        ))}
        <Button size="sm" onClick={() => setPicking((value) => !value)}>
          {picking ? "Cancel" : "Other champion"}
        </Button>
        <Button
          size="sm"
          className="ml-auto"
          aria-label={`Drop ${champion?.name ?? "this card"} from the import`}
          onClick={onDrop}
        >
          <X aria-hidden />
        </Button>
      </div>

      {picking && (
        <ChampionPicker
          champions={champions}
          onPick={(picked) => {
            onChange({ championId: picked.id });
            setPicking(false);
          }}
        />
      )}

      <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
        <Field label="Rarity">
          <NativeSelect
            size="sm"
            value={row.stars}
            onChange={(event) => setStars(Number(event.target.value))}
          >
            {(starChoices.includes(row.stars)
              ? starChoices
              : [...starChoices, row.stars].sort()
            ).map((value) => (
              <option key={value} value={value}>
                {value}★
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field label={row.rankEstimated ? "Rank (to verify)" : "Rank"}>
          <NativeSelect
            size="sm"
            value={row.rank}
            onChange={(event) =>
              onChange({ rank: Number(event.target.value), rankEstimated: false })
            }
          >
            {rankOptionsFor(row.stars).map((value) => (
              <option key={value} value={value}>
                R{value}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field
          label={`Signature (0–${signatureMax})${row.signatureEstimated ? ", to verify" : ""}`}
        >
          <Input
            size="sm"
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete="off"
            onFocus={(event) => event.currentTarget.select()}
            value={String(row.signature)}
            onChange={(event) =>
              onChange({
                signature: Number(normalizeSignature(event.target.value, signatureMax) || 0),
                signatureEstimated: false,
              })
            }
          />
        </Field>
        <Field label="Ascension">
          <NativeSelect
            size="sm"
            value={Math.min(row.ascension, ascensionChoices.length - 1)}
            disabled={ascensionChoices.length === 1}
            onChange={(event) => onChange({ ascension: Number(event.target.value) })}
          >
            {ascensionChoices.map((value) => (
              <option key={value} value={value}>
                {ascensionLabel(value)}
              </option>
            ))}
          </NativeSelect>
        </Field>
      </div>

      {(problem || row.notes.length > 0) && (
        <ul className="text-caption text-fg-muted flex flex-col gap-0.5">
          {problem && (
            <li className="text-danger flex items-start gap-1.5">
              <TriangleAlert aria-hidden className="mt-0.5 size-3.5 shrink-0" />
              <span>
                <strong>To fix:</strong> {problem}
              </span>
            </li>
          )}
          {row.notes.map((note) => (
            <li key={note} className="flex items-start gap-1.5">
              <Eye aria-hidden className="text-accent-ink mt-0.5 size-3.5 shrink-0" />
              {note}
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

/**
 * Import champions from screenshots of the in-game Battlegrounds Deck. The screenshots are read in the browser
 * (nothing is uploaded or stored); the result is shown for review and only saved once confirmed.
 */
export function ImportDialog({
  memberId,
  champions,
  existing,
  ascensionLimits,
  tutorialSeen,
  tutorialImageUrls,
  onTutorialDone,
  open,
  onOpenChange,
}: {
  ascensionLimits: AscensionLimits;
  /** The tutorial was dismissed before: go straight to choosing the screenshots. */
  tutorialSeen: boolean;
  tutorialImageUrls: Readonly<Record<string, string>>;
  onTutorialDone: () => void;
  memberId: number;
  champions: readonly ChampionOption[];
  /** What the member already has, to tell new entries from updates. */
  existing: readonly { championId: number; stars: number }[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [step, setStep] = useState<Step>({ kind: "pick" });
  const [showingTutorial, setShowingTutorial] = useState(!tutorialSeen);
  const [rows, setRows] = useState<ReviewRow[]>([]);
  const [notice, setNotice] = useState<string | undefined>();
  const [report, setReport] = useState<ScreenshotReport>({});
  const [confirmingClose, setConfirmingClose] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const reading = useRef<AbortController | undefined>(undefined);
  const saved = step.kind === "done";

  // The portraits are the slow part: start loading them as soon as the window opens. Once saved they are of
  // no more use: free the memory then, not when the page is left.
  useEffect(() => {
    if (saved) releaseImport();
    else if (open) prepareImport(champions).catch(() => undefined);
  }, [open, champions, saved]);
  // Closing the window stops whatever is still running and frees the memory.
  useEffect(
    () => () => {
      reading.current?.abort();
      releaseImport();
    },
    [],
  );

  const [saveState, saveAction, saving] = useActionState(
    async (previous: ImportActionState, formData: FormData) => {
      const result = await importRosterEntries(previous, formData);
      if (result.ok) {
        setStep({ kind: "done", created: result.created ?? 0, updated: result.updated ?? 0 });
        setRows([]);
      }
      return result;
    },
    { ok: false } as ImportActionState,
  );

  const problems = useMemo(() => {
    const dupes = duplicateKeys(rows);
    return new Map(
      rows.map((row) => {
        const own = rowProblem(row, memberId, champions, ascensionLimits);
        if (own) return [row.key, own] as const;
        if (row.championId !== null && dupes.has(`${row.championId}|${row.stars}`)) {
          return [
            row.key,
            "The same champion and rarity is in this list twice. Keep one: drop the other or change it.",
          ] as const;
        }
        return [row.key, undefined] as const;
      }),
    );
  }, [rows, memberId, champions, ascensionLimits]);
  const have = useMemo(
    () => new Set(existing.map((e) => `${e.championId}|${e.stars}`)),
    [existing],
  );
  const summary = useMemo(
    () => summarize(rows, existing, memberId, champions, ascensionLimits),
    [rows, existing, memberId, champions, ascensionLimits],
  );

  async function start(files: File[]) {
    if (files.length === 0) return;
    setStep({ kind: "reading", status: undefined });
    const controller = new AbortController();
    reading.current = controller;
    try {
      const { cards, cardsPerScreenshot, missingPortraits, pictures } = await importFromScreenshots(
        files,
        champions,
        (status) => setStep({ kind: "reading", status }),
        controller.signal,
      );
      if (cards.length === 0) {
        setStep({
          kind: "pick",
          error:
            "No champion cards were found. Use screenshots of the Battlegrounds Deck or My Champions screen (the grid of champion cards).",
        });
        return;
      }
      setReport(
        screenshotReport(
          files.map((file) => file.name),
          cardsPerScreenshot,
        ),
      );
      const parts: string[] = [];
      if (missingPortraits.length > 0) {
        parts.push(
          `${missingPortraits.length} champions have no portrait and cannot be recognised, so check the cards for: ${missingPortraits.slice(0, 12).join(", ")}${missingPortraits.length > 12 ? ", …" : ""}.`,
        );
      }
      setNotice(parts.length > 0 ? parts.join(" ") : undefined);
      const read = toReviewRows(cards, champions, ascensionLimits, pictures);
      setRows(orderByAttention(read, memberId, champions, ascensionLimits));
      setStep({ kind: "review" });
    } catch (error) {
      if (controller.signal.aborted) return;
      setStep({
        kind: "pick",
        error:
          error instanceof ImportError
            ? error.message
            : "The screenshots could not be read. Try again with fewer or smaller images.",
      });
    }
  }

  // ESC, X, the overlay and Cancel all land here: unsaved work is never dropped without asking.
  // With every card dropped there is nothing to lose: closing goes straight back to the roster.
  const hasUnsavedWork = (step.kind === "review" && rows.length > 0) || step.kind === "reading";
  function handleOpenChange(next: boolean) {
    if (!next && hasUnsavedWork) {
      setConfirmingClose(true);
      return;
    }
    onOpenChange(next);
  }
  function discard() {
    setConfirmingClose(false);
    setRows([]);
    setStep({ kind: "pick" });
    onOpenChange(false);
  }

  const progress = step.kind === "reading" ? statusText(step.status) : undefined;
  const saveable = rows.filter((row) => !problems.get(row.key));

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        className={cn(
          "md:w-[min(94vw,860px)]",
          // A fixed height under the tutorial, so that its buttons stay where they are.
          step.kind === "pick" && showingTutorial && "md:h-[min(88dvh,720px)]",
        )}
      >
        <DialogHeader>
          <div className="flex items-start gap-2">
            <DialogTitle>Import your Battlegrounds Deck</DialogTitle>
            {step.kind === "pick" && !showingTutorial && (
              <Button
                size="icon"
                className="-mt-2 ml-auto"
                aria-label="How to take the screenshots"
                title="How to take the screenshots"
                onClick={() => setShowingTutorial(true)}
              >
                <CircleHelp aria-hidden />
              </Button>
            )}
          </div>
        </DialogHeader>

        {step.kind === "pick" && showingTutorial && (
          <DialogBody>
            <DialogDescription>How to take the screenshots in the game.</DialogDescription>
            <BattleDeckTutorial
              imageUrls={tutorialImageUrls}
              onDone={() => {
                setShowingTutorial(false);
                onTutorialDone();
              }}
            />
          </DialogBody>
        )}

        {step.kind === "pick" && !showingTutorial && (
          <>
            <DialogBody>
              <DialogDescription>
                Pick the screenshots of your Battlegrounds Deck. Overlapping screenshots are fine:
                duplicates are merged, and the same champion at different rarities is kept as
                separate entries. Screenshots of My Champions work too, but they do not show rank
                and signature, so those are marked to verify.
              </DialogDescription>
              <p className="text-small text-fg-muted">
                Screenshots are read in your browser. They are not uploaded and not stored.
              </p>
              {step.error && (
                <p role="alert" className="text-small text-danger">
                  {step.error}
                </p>
              )}
              <input
                ref={fileInput}
                type="file"
                accept="image/*"
                multiple
                className="sr-only"
                aria-label="Screenshots"
                onChange={(event) => {
                  const files = Array.from(event.target.files ?? []);
                  event.target.value = "";
                  void start(files);
                }}
              />
            </DialogBody>
            <DialogFooter>
              <Button variant="primary" onClick={() => fileInput.current?.click()}>
                <ImagePlus aria-hidden /> Choose screenshots
              </Button>
              <DialogClose asChild>
                <Button>Close</Button>
              </DialogClose>
            </DialogFooter>
          </>
        )}

        {progress && (
          <DialogBody>
            <DialogDescription>This takes a little while. Keep this window open.</DialogDescription>
            <ProgressBar value={progress.value} max={progress.max} label={progress.text} />
            <p role="status" className="text-small text-fg-muted flex items-center gap-3">
              {progress.text}
              <Spinner size={20} label="Working" />
            </p>
          </DialogBody>
        )}

        {step.kind === "review" && (
          <DialogForm action={saveAction}>
            <DialogBody>
              <DialogDescription>
                Check what was read. Cards that need a look come first. Fix anything that is wrong
                or drop a card; nothing is saved until you confirm.
              </DialogDescription>
              <input type="hidden" name="memberId" value={memberId} />
              <input
                type="hidden"
                name="rows"
                value={JSON.stringify(
                  saveable.map((r) => ({
                    championId: r.championId,
                    stars: r.stars,
                    rank: r.rank,
                    signature: r.signature,
                    ascension: r.ascension,
                    rankEstimated: r.rankEstimated,
                    signatureEstimated: r.signatureEstimated,
                    awakened: r.awakened,
                  })),
                )}
              />
              {report.missed && (
                <p role="alert" className="text-small text-danger">
                  {report.missed}
                </p>
              )}
              {notice && <p className="text-small text-fg-muted">{notice}</p>}
              {rows.some((row) => row.rankEstimated || row.signatureEstimated) && (
                <p className="text-small text-fg-muted">
                  Rank or signature are not on every screenshot. Where they were missing they are
                  set to the usual values and marked &quot;to verify&quot;; a value you already have
                  in your roster is kept. Change a value here to confirm it.
                </p>
              )}
              <p className="text-small" role="status">
                <span className="text-body-strong">{rows.length}</span> cards found:{" "}
                {summary.create} new, {summary.update} already in your roster
                {summary.invalid > 0 && (
                  <>
                    , <span className="text-danger">{summary.invalid} to fix</span>
                  </>
                )}
                .
              </p>
              {report.counts && <p className="text-small text-fg-muted">{report.counts}</p>}
              <p className="text-caption text-fg-muted flex flex-wrap gap-x-4 gap-y-1">
                <span className="flex items-center gap-1.5">
                  <span aria-hidden className="border-danger size-3 rounded-sm border-2" /> Red: to
                  fix before importing
                </span>
                <span className="flex items-center gap-1.5">
                  <span aria-hidden className="border-accent-ink size-3 rounded-sm border-2" />{" "}
                  Violet: read with some doubt, worth a look
                </span>
              </p>
              <ul className="flex flex-col gap-3">
                {rows.map((row) => (
                  <ReviewRowView
                    key={row.key}
                    row={row}
                    ascensionLimits={ascensionLimits}
                    champions={champions}
                    problem={problems.get(row.key)}
                    existing={row.championId !== null && have.has(`${row.championId}|${row.stars}`)}
                    onChange={(change) =>
                      setRows((all) =>
                        all.map((r) => (r.key === row.key ? { ...r, ...change } : r)),
                      )
                    }
                    onDrop={() => setRows((all) => all.filter((r) => r.key !== row.key))}
                  />
                ))}
              </ul>
            </DialogBody>
            <DialogFooter
              message={
                <>
                  {!saveState.ok && saveState.message && (
                    <p role="alert" className="text-small text-danger">
                      {saveState.message}
                    </p>
                  )}
                  {summary.invalid > 0 && (
                    <p className="text-caption text-fg-muted">
                      Fix or drop the cards marked in red to import.
                    </p>
                  )}
                </>
              }
            >
              <Button
                type="submit"
                variant="primary"
                loading={saving}
                disabled={summary.invalid > 0 || rows.length === 0}
              >
                Import {saveable.length} {saveable.length === 1 ? "champion" : "champions"}
              </Button>
              <DialogClose asChild>
                <Button>{rows.length === 0 ? "Close" : "Cancel"}</Button>
              </DialogClose>
              {/* Icon alone, so the three actions stay on one row on a phone. */}
              <Button
                size="icon"
                className="ml-auto"
                aria-label="Pick other screenshots"
                title="Pick other screenshots"
                onClick={() => setStep({ kind: "pick" })}
              >
                <ImagePlus aria-hidden />
              </Button>
            </DialogFooter>
          </DialogForm>
        )}

        {step.kind === "done" && (
          <>
            <DialogBody>
              <DialogDescription>
                {step.created} added, {step.updated} updated.
              </DialogDescription>
            </DialogBody>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="primary">Done</Button>
              </DialogClose>
            </DialogFooter>
          </>
        )}
      </DialogContent>
      <ConfirmDialog
        open={confirmingClose}
        onOpenChange={setConfirmingClose}
        title="Discard the import?"
        description={
          step.kind === "review"
            ? `The ${rows.length} cards read from your screenshots will be lost. Nothing has been saved to your roster yet.`
            : "The screenshots are still being read. If you leave now, the work is lost and nothing is saved."
        }
        confirmLabel="Discard"
        cancelLabel="Keep reviewing"
        onConfirm={discard}
      />
    </Dialog>
  );
}
