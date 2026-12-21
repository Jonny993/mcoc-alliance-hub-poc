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
import { ProgressBar } from "@mcoc/ui/progress-bar";
import { Eye, TriangleAlert, Video, X } from "lucide-react";
import { useActionState, useEffect, useMemo, useRef, useState } from "react";

import type { DefenseActionState } from "@/features/defense/actions";
import { ChampionPicker } from "@/features/roster/champion-picker";
import type { ChampionOption } from "@/features/roster/types";

import { saveWarDefenders } from "../actions";
import type { ChampionLite } from "../types";
import { VideoImportError, importFromVideo, prepareVideoImport, type VideoStatus } from "./browser";
import {
  defendersPayload,
  duplicateNodes,
  orderByAttention,
  summarizeVideo,
  toVideoRows,
  type VideoReviewRow,
} from "./review";

type Step =
  | { kind: "pick"; error?: string }
  | { kind: "reading"; status: VideoStatus | undefined }
  | { kind: "review" }
  | { kind: "done"; saved: number };

function statusText(status: VideoStatus | undefined): { text: string; value: number; max: number } {
  if (!status) return { text: "Starting…", value: 0, max: 1 };
  if (status.phase === "portraits") {
    return { text: "Loading champion portraits…", value: status.done, max: status.total };
  }
  if (status.phase === "engine") return { text: "Preparing the text reader…", value: 0, max: 1 };
  return {
    text: `Reading the video… ${status.done} of ${status.total}`,
    value: status.done,
    max: status.total,
  };
}

function RowView({
  row,
  champions,
  options,
  duplicateOf,
  onChange,
}: {
  row: VideoReviewRow;
  champions: ReadonlyMap<number, ChampionLite>;
  options: readonly ChampionOption[];
  /** The other nodes with the same champion, if any. */
  duplicateOf: readonly number[] | undefined;
  onChange: (chosen: number | null) => void;
}) {
  const [picking, setPicking] = useState(false);
  const chosen = row.chosen === null ? undefined : champions.get(row.chosen);
  const existing = row.existing === null ? undefined : champions.get(row.existing);
  // Red: nothing chosen. Violet: a guess worth a look. Plain: read with confidence.
  const tone =
    row.chosen === null
      ? "border-danger bg-danger/5"
      : row.state === "sure" && !duplicateOf
        ? "border-line"
        : "border-accent-ink";
  const alternatives = row.suggestions
    .filter((id) => id !== row.chosen)
    .map((id) => champions.get(id))
    .filter((c): c is ChampionLite => c !== undefined);
  return (
    <li className={`rounded-card bg-surface flex flex-col gap-2 border p-3 ${tone}`}>
      <div className="flex items-start gap-3">
        <span
          aria-label={`Node ${row.node}`}
          className="bg-surface-2 text-body-strong flex size-9 shrink-0 items-center justify-center rounded-full tabular-nums"
        >
          {row.node}
        </span>
        {row.picture ? (
          // eslint-disable-next-line @next/next/no-img-element -- a data URL made in the browser
          <img
            src={row.picture}
            alt={`Node ${row.node} as it appears in your video`}
            title="From your video"
            className="border-line h-14 w-auto shrink-0 rounded-md border"
          />
        ) : (
          <span
            aria-hidden
            className="border-line text-caption text-fg-muted flex h-14 w-14 shrink-0 items-center justify-center rounded-md border border-dashed"
          >
            no view
          </span>
        )}
        {chosen ? (
          <ChampionAvatar {...chosen} className="size-14 shrink-0" />
        ) : (
          <span
            aria-hidden
            className="border-danger size-14 shrink-0 rounded-full border-2 border-dashed"
          />
        )}
        <div className="min-w-0 flex-1">
          <p className="text-body-strong truncate">{chosen?.name ?? "Not read"}</p>
          <p className="text-caption text-fg-muted">
            {chosen
              ? row.sightings > 0
                ? `Seen in ${row.sightings} ${row.sightings === 1 ? "frame" : "frames"}`
                : "Picked by you"
              : row.sightings > 0
                ? "The champion could not be recognised"
                : "This node was not in the video"}
          </p>
        </div>
        {chosen && (
          <Button
            size="sm"
            aria-label={`Leave node ${row.node} empty`}
            onClick={() => onChange(null)}
          >
            <X aria-hidden />
          </Button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {alternatives.map((alt) => (
          <button
            key={alt.id}
            type="button"
            onClick={() => onChange(alt.id)}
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

      {picking && (
        <ChampionPicker
          champions={options}
          onPick={(picked) => {
            onChange(picked.id);
            setPicking(false);
          }}
        />
      )}

      {(duplicateOf || (existing && row.chosen !== existing.id)) && (
        <ul className="text-caption text-fg-muted flex flex-col gap-0.5">
          {duplicateOf && (
            <li className="flex items-start gap-1.5">
              <Eye aria-hidden className="text-accent-ink mt-0.5 size-3.5 shrink-0" />
              Also chosen on node{duplicateOf.length > 2 ? "s" : ""}{" "}
              {duplicateOf.filter((n) => n !== row.node).join(", ")}.
            </li>
          )}
          {existing && row.chosen !== existing.id && (
            <li className="flex items-start gap-1.5">
              <TriangleAlert aria-hidden className="text-accent-ink mt-0.5 size-3.5 shrink-0" />
              {row.chosen === null
                ? `${existing.name} is on this node now and stays.`
                : `Replaces ${existing.name}, who is on this node now.`}
            </li>
          )}
        </ul>
      )}
    </li>
  );
}

/**
 * Fills the opposing defenders of one battlegroup from a screen recording of the in-game war map.
 * The video is read in the browser (nothing is uploaded or stored); the result is shown for review and
 * only saved once confirmed.
 */
export function VideoImportDialog({
  warId,
  battlegroup,
  champions,
  defenders,
  open,
  onOpenChange,
}: {
  warId: number;
  battlegroup: number;
  champions: readonly ChampionLite[];
  /** The defenders already on the map: node number -> champion id. */
  defenders: ReadonlyMap<number, number>;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [step, setStep] = useState<Step>({ kind: "pick" });
  const [rows, setRows] = useState<VideoReviewRow[]>([]);
  const [notice, setNotice] = useState<string | undefined>();
  const [confirmingClose, setConfirmingClose] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const byId = useMemo(() => new Map(champions.map((c) => [c.id, c])), [champions]);
  const options = useMemo<ChampionOption[]>(
    () => champions.map((c) => ({ ...c, maxRarity: null })),
    [champions],
  );

  // Start the slow preparation (portraits, search indexes) while the person is still choosing the video.
  useEffect(() => {
    if (open) void prepareVideoImport(champions).catch(() => undefined);
  }, [open, champions]);

  const [saveState, saveAction, saving] = useActionState(
    async (previous: DefenseActionState, formData: FormData) => {
      const result = await saveWarDefenders(previous, formData);
      if (result.ok) setStep({ kind: "done", saved: summarizeVideo(rows).toSave });
      return result;
    },
    { ok: false } as DefenseActionState,
  );

  const summary = useMemo(() => summarizeVideo(rows), [rows]);
  const duplicates = useMemo(() => duplicateNodes(rows), [rows]);
  const unread = rows.filter((row) => row.chosen === null).length;

  async function start(file: File | undefined) {
    if (!file) return;
    setStep({ kind: "reading", status: undefined });
    try {
      const { readings, pictures, missingPortraits } = await importFromVideo(
        file,
        champions,
        (status) => setStep({ kind: "reading", status }),
      );
      if (readings.length === 0) {
        setStep({
          kind: "pick",
          error:
            "No defenders were found. Record the war map zoomed in, with the node numbers visible, and scroll slowly.",
        });
        return;
      }
      setNotice(
        missingPortraits.length > 0
          ? `${missingPortraits.length} champions have no portrait and cannot be recognised: ${missingPortraits.slice(0, 10).join(", ")}${missingPortraits.length > 10 ? ", …" : ""}.`
          : undefined,
      );
      setRows(orderByAttention(toVideoRows(readings, defenders, pictures)));
      setStep({ kind: "review" });
    } catch (error) {
      setStep({
        kind: "pick",
        error:
          error instanceof VideoImportError
            ? error.message
            : "The video could not be read. Try a shorter recording.",
      });
    }
  }

  // ESC, X, the overlay and Cancel all land here: unsaved work is never dropped without asking.
  const hasUnsavedWork = step.kind === "review" || step.kind === "reading";
  function handleOpenChange(next: boolean) {
    if (!next && hasUnsavedWork) {
      setConfirmingClose(true);
      return;
    }
    if (!next) setStep({ kind: "pick" });
    onOpenChange(next);
  }
  function discard() {
    setConfirmingClose(false);
    setRows([]);
    setStep({ kind: "pick" });
    onOpenChange(false);
  }

  const progress = step.kind === "reading" ? statusText(step.status) : undefined;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="md:w-[min(94vw,760px)]">
        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-5">
          <DialogTitle className="pr-8">Defenders from video · BG{battlegroup}</DialogTitle>

          {step.kind === "pick" && (
            <>
              <DialogDescription>
                Pick a screen recording of the opposing alliance&apos;s war map for this
                battlegroup, zoomed in, with the node numbers visible. Scroll slowly over the whole
                map and avoid tapping nodes (panels cover the champions). One video for each
                battlegroup.
              </DialogDescription>
              <p className="text-small text-fg-muted">
                The video is read in your browser. It is not uploaded and not stored.
              </p>
              {step.error && (
                <p role="alert" className="text-small text-danger">
                  {step.error}
                </p>
              )}
              <input
                ref={fileInput}
                type="file"
                accept="video/*"
                className="sr-only"
                aria-label="Screen recording"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = "";
                  void start(file);
                }}
              />
              <div className="flex flex-wrap gap-2">
                <Button variant="primary" onClick={() => fileInput.current?.click()}>
                  <Video aria-hidden /> Choose video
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
                This takes a minute or two. Keep this window open.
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
                Check what was read. Nodes that need a look come first. Fix anything that is wrong;
                nothing is saved until you confirm.
              </DialogDescription>
              <input type="hidden" name="warId" value={warId} />
              <input type="hidden" name="battlegroup" value={battlegroup} />
              <input type="hidden" name="defenders" value={defendersPayload(rows)} />
              {notice && <p className="text-small text-fg-muted">{notice}</p>}
              <p className="text-small" role="status">
                <span className="text-body-strong">{summary.toSave}</span> of 50 nodes will be saved
                {unread > 0 && (
                  <>
                    , <span className="text-danger">{unread} left empty</span>
                  </>
                )}
                {summary.replaced > 0 && <>, {summary.replaced} replace the current defender</>}.
              </p>
              <p className="text-caption text-fg-muted flex flex-wrap gap-x-4 gap-y-1">
                <span className="flex items-center gap-1.5">
                  <span aria-hidden className="border-danger size-3 rounded-sm border-2" /> Red: not
                  read, pick the champion or leave it empty
                </span>
                <span className="flex items-center gap-1.5">
                  <span aria-hidden className="border-accent-ink size-3 rounded-sm border-2" />{" "}
                  Violet: a guess, worth a look
                </span>
              </p>
              <ul className="flex flex-col gap-3">
                {rows.map((row) => (
                  <RowView
                    key={row.node}
                    row={row}
                    champions={byId}
                    options={options}
                    duplicateOf={duplicates.get(row.node)}
                    onChange={(chosen) =>
                      setRows((all) => all.map((r) => (r.node === row.node ? { ...r, chosen } : r)))
                    }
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
                  loading={saving}
                  disabled={summary.toSave === 0}
                >
                  Save {summary.toSave} {summary.toSave === 1 ? "defender" : "defenders"}
                </Button>
                <Button onClick={() => setStep({ kind: "pick" })}>Start over</Button>
                <DialogClose asChild>
                  <Button>Cancel</Button>
                </DialogClose>
              </div>
            </form>
          )}

          {step.kind === "done" && (
            <>
              <DialogDescription>
                {step.saved} {step.saved === 1 ? "defender" : "defenders"} saved on the map.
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
      <Dialog open={confirmingClose} onOpenChange={setConfirmingClose}>
        <DialogContent className="md:w-[min(94vw,440px)]">
          <div className="flex flex-col gap-4 p-5">
            <DialogTitle>Discard the import?</DialogTitle>
            <DialogDescription>
              {step.kind === "review"
                ? "What was read from your video will be lost. Nothing has been saved to the map yet."
                : "The video is still being read. If you leave now, the work is lost and nothing is saved."}
            </DialogDescription>
            <div className="flex flex-wrap gap-2">
              <Button variant="primary" onClick={() => setConfirmingClose(false)}>
                Keep reviewing
              </Button>
              <Button onClick={discard}>Discard</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </Dialog>
  );
}
