"use client";

import type { ImportedCard } from "@mcoc/roster-import";
import { Button } from "@mcoc/ui/button";
import { championClassLabels, championInitials } from "@mcoc/ui/champion-card";
import { ChampionPortrait } from "@mcoc/ui/champion-portrait";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@mcoc/ui/dialog";
import { ProgressBar } from "@mcoc/ui/progress-bar";
import { ImagePlus, TriangleAlert, X } from "lucide-react";
import { useActionState, useMemo, useRef, useState } from "react";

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
import { ImportError, importFromScreenshots, type ImportStatus } from "./browser";
import { duplicateKeys, rowProblem, summarize, toReviewRows, type ReviewRow } from "./review";

const inputClass =
  "border-line bg-bg text-small text-fg focus:border-accent-ink h-9 w-full min-w-0 rounded-md border px-2 outline-none disabled:opacity-45";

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
  duplicate,
  existing,
  onChange,
  onDrop,
}: {
  row: ReviewRow;
  champions: readonly ChampionOption[];
  problem: string | undefined;
  duplicate: boolean;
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
  const ascensionChoices = ascensionOptionsFor(row.stars);
  const signatureMax = maxSignatureFor(row.stars);

  const setStars = (stars: number) =>
    onChange({
      stars,
      rank: Math.min(row.rank, maxRankFor(stars)),
      signature: Math.min(row.signature, maxSignatureFor(stars)),
      ascension: Math.min(row.ascension, maxAscensionFor(stars)),
    });

  const hasNotes = row.notes.length > 0 || Boolean(problem) || duplicate;
  return (
    <li
      className={`rounded-card bg-surface flex flex-col gap-3 border p-3 ${hasNotes ? "border-warning" : "border-line"}`}
    >
      <div className="flex items-start gap-3">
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
              <span aria-hidden className="heading text-[18px] text-[var(--cls)] normal-case">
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
          <p className="text-caption text-fg-muted">
            {champion ? championClassLabels[champion.championClass] : "Pick the champion"}
            {existing ? " · already in your roster, will be updated" : ""}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            {alternatives.map((alt) => (
              <button
                key={alt.id}
                type="button"
                onClick={() => onChange({ championId: alt.id })}
                className="border-line text-caption hover:border-accent-ink rounded-pill border px-2 py-0.5"
              >
                {alt.name}?
              </button>
            ))}
            <button
              type="button"
              onClick={() => setPicking((value) => !value)}
              className="text-caption text-accent-ink underline underline-offset-2"
            >
              {picking ? "Cancel" : "Other champion"}
            </button>
          </div>
        </div>
        <Button
          size="sm"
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
          <select
            value={row.stars}
            onChange={(event) => setStars(Number(event.target.value))}
            className={inputClass}
          >
            {(starChoices.includes(row.stars)
              ? starChoices
              : [...starChoices, row.stars].sort()
            ).map((value) => (
              <option key={value} value={value}>
                {value}★
              </option>
            ))}
          </select>
        </Field>
        <Field label={row.rankEstimated ? "Rank (to verify)" : "Rank"}>
          <select
            value={row.rank}
            onChange={(event) =>
              onChange({ rank: Number(event.target.value), rankEstimated: false })
            }
            className={inputClass}
          >
            {rankOptionsFor(row.stars).map((value) => (
              <option key={value} value={value}>
                R{value}
              </option>
            ))}
          </select>
        </Field>
        <Field
          label={`Signature (0–${signatureMax})${row.signatureEstimated ? ", to verify" : ""}`}
        >
          <input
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
            className={inputClass}
          />
        </Field>
        <Field label="Ascension">
          <select
            value={Math.min(row.ascension, ascensionChoices.length - 1)}
            disabled={ascensionChoices.length === 1}
            onChange={(event) => onChange({ ascension: Number(event.target.value) })}
            className={inputClass}
          >
            {ascensionChoices.map((value) => (
              <option key={value} value={value}>
                {ascensionLabel(value)}
              </option>
            ))}
          </select>
        </Field>
      </div>

      {hasNotes && (
        <ul className="text-caption text-fg-muted flex flex-col gap-0.5">
          {problem && <li className="text-danger">{problem}</li>}
          {duplicate && (
            <li>Another card has the same champion and rarity: only the last one is kept.</li>
          )}
          {row.notes.map((note) => (
            <li key={note} className="flex items-start gap-1.5">
              <TriangleAlert aria-hidden className="text-warning mt-0.5 size-3.5 shrink-0" />
              {note}
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

/**
 * Import champions from screenshots of the in-game Battle Deck. The screenshots are read in the browser
 * (nothing is uploaded or stored); the result is shown for review and only saved once confirmed.
 */
export function ImportDialog({
  memberId,
  champions,
  existing,
  open,
  onOpenChange,
}: {
  memberId: number;
  champions: readonly ChampionOption[];
  /** What the member already has, to tell new entries from updates. */
  existing: readonly { championId: number; stars: number }[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [step, setStep] = useState<Step>({ kind: "pick" });
  const [rows, setRows] = useState<ReviewRow[]>([]);
  const [notice, setNotice] = useState<string | undefined>();
  const fileInput = useRef<HTMLInputElement>(null);

  const [saveState, saveAction, saving] = useActionState(
    async (previous: ImportActionState, formData: FormData) => {
      const result = await importRosterEntries(previous, formData);
      if (result.ok)
        setStep({ kind: "done", created: result.created ?? 0, updated: result.updated ?? 0 });
      return result;
    },
    { ok: false } as ImportActionState,
  );

  const problems = useMemo(
    () => new Map(rows.map((row) => [row.key, rowProblem(row, memberId, champions)])),
    [rows, memberId, champions],
  );
  const dupes = useMemo(() => duplicateKeys(rows), [rows]);
  const have = useMemo(
    () => new Set(existing.map((e) => `${e.championId}|${e.stars}`)),
    [existing],
  );
  const summary = useMemo(
    () => summarize(rows, existing, memberId, champions),
    [rows, existing, memberId, champions],
  );

  async function start(files: File[]) {
    if (files.length === 0) return;
    setStep({ kind: "reading", status: undefined });
    try {
      const { cards, screenshotsWithCards } = await importFromScreenshots(
        files,
        champions,
        (status) => setStep({ kind: "reading", status }),
      );
      if (cards.length === 0) {
        setStep({
          kind: "pick",
          error:
            "No champion cards were found. Use screenshots of the Battle Deck or My Champions screen (the grid of champion cards).",
        });
        return;
      }
      setNotice(
        screenshotsWithCards < files.length
          ? `${files.length - screenshotsWithCards} of ${files.length} screenshots had no readable cards and were skipped.`
          : undefined,
      );
      setRows(toReviewRows(cards as ImportedCard[], champions));
      setStep({ kind: "review" });
    } catch (error) {
      setStep({
        kind: "pick",
        error:
          error instanceof ImportError
            ? error.message
            : "The screenshots could not be read. Try again with fewer or smaller images.",
      });
    }
  }

  const progress = step.kind === "reading" ? statusText(step.status) : undefined;
  const saveable = rows.filter((row) => !problems.get(row.key));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="md:w-[min(94vw,860px)]">
        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-5">
          <DialogTitle>Import from screenshots</DialogTitle>

          {step.kind === "pick" && (
            <>
              <DialogDescription>
                Pick screenshots of the in-game Battle Deck or My Champions screen (a grid of
                champion cards). Battle Deck shows rank and signature; My Champions does not, so
                those are filled in with the usual values and marked to verify. Overlapping
                screenshots are fine: duplicates are merged, and the Battle Deck wins. The same
                champion at different rarities is kept as separate entries.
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
              <div className="flex flex-wrap gap-2">
                <Button variant="primary" onClick={() => fileInput.current?.click()}>
                  <ImagePlus aria-hidden /> Choose screenshots
                </Button>
                <DialogClose asChild>
                  <Button>Close</Button>
                </DialogClose>
              </div>
            </>
          )}

          {progress && (
            <>
              <DialogDescription>
                This takes a little while. Keep this window open.
              </DialogDescription>
              <ProgressBar value={progress.value} max={progress.max} label={progress.text} />
              <p role="status" className="text-small text-fg-muted">
                {progress.text}
              </p>
            </>
          )}

          {step.kind === "review" && (
            <form action={saveAction} className="flex flex-col gap-4">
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
              <ul className="flex flex-col gap-3">
                {rows.map((row) => (
                  <ReviewRowView
                    key={row.key}
                    row={row}
                    champions={champions}
                    problem={problems.get(row.key)}
                    duplicate={
                      row.championId !== null && dupes.has(`${row.championId}|${row.stars}`)
                    }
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
              {!saveState.ok && saveState.message && (
                <p role="alert" className="text-small text-danger">
                  {saveState.message}
                </p>
              )}
              <div className="flex flex-wrap gap-2">
                <Button
                  type="submit"
                  variant="primary"
                  disabled={saving || summary.invalid > 0 || rows.length === 0}
                >
                  Import {saveable.length} {saveable.length === 1 ? "champion" : "champions"}
                </Button>
                <Button onClick={() => setStep({ kind: "pick" })}>Start over</Button>
                <DialogClose asChild>
                  <Button>Cancel</Button>
                </DialogClose>
                {summary.invalid > 0 && (
                  <p className="text-caption text-fg-muted self-center">
                    Fix or drop the cards marked in red to import.
                  </p>
                )}
              </div>
            </form>
          )}

          {step.kind === "done" && (
            <>
              <DialogDescription>
                {step.created} added, {step.updated} updated.
              </DialogDescription>
              <div className="flex gap-2">
                <DialogClose asChild>
                  <Button variant="primary">Done</Button>
                </DialogClose>
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
