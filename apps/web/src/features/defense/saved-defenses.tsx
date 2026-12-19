"use client";

import { Button } from "@mcoc/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@mcoc/ui/dialog";
import { Download, Save, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";

import { deleteSavedDefense, importDefense, saveDefense, type DefenseActionState } from "./actions";
import type { ImportSource } from "./queries";

const inputClass =
  "border-line bg-bg text-small text-fg focus:border-accent-ink h-10 w-full min-w-0 rounded-md border px-3 outline-none";

type Run = (
  action: (previous: DefenseActionState, formData: FormData) => Promise<DefenseActionState>,
  data: Record<string, string | number>,
  onDone?: () => void,
) => void;

/**
 * Copy a defense into the open war from another war (the previous season comes first) or from a
 * saved defense, for the battlegroup on screen or for all three. Also saves the open war's defense
 * under a name. Replacing existing defenders, deleting and saving all go through a dialog.
 */
export function SavedDefenses({
  warId,
  battlegroup,
  sources,
  targetCounts,
  canEdit,
}: {
  warId: number;
  battlegroup: number;
  sources: readonly ImportSource[];
  /** Defenders already in the open war, per battlegroup (index 0 is BG1). */
  targetCounts: readonly [number, number, number];
  canEdit: boolean;
}) {
  const [sourceValue, setSourceValue] = useState(sources[0]?.value ?? "");
  const [pendingImport, setPendingImport] = useState<"all" | "1" | "2" | "3" | undefined>();
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState("");
  const [deleting, setDeleting] = useState<ImportSource | undefined>();
  const [message, setMessage] = useState<{ ok: boolean; text: string } | undefined>();
  const [pending, startTransition] = useTransition();

  const source = sources.find((s) => s.value === sourceValue) ?? sources[0];
  const savedList = sources.filter((s) => s.kind === "saved");

  const run: Run = (action, data, onDone) => {
    const formData = new FormData();
    for (const [key, value] of Object.entries(data)) formData.set(key, String(value));
    startTransition(async () => {
      const result = await action({ ok: false }, formData);
      setMessage(result.message ? { ok: result.ok, text: result.message } : undefined);
      if (result.ok) onDone?.();
    });
  };

  const replaced = (scope: "all" | "1" | "2" | "3") =>
    scope === "all"
      ? targetCounts[0] + targetCounts[1] + targetCounts[2]
      : targetCounts[Number(scope) - 1]!;
  const available = (scope: "all" | "1" | "2" | "3") =>
    !source
      ? 0
      : scope === "all"
        ? source.counts[0] + source.counts[1] + source.counts[2]
        : source.counts[Number(scope) - 1]!;

  const startImport = (scope: "all" | "1" | "2" | "3") => {
    if (replaced(scope) > 0) setPendingImport(scope);
    else doImport(scope);
  };
  const doImport = (scope: "all" | "1" | "2" | "3") => {
    if (!source) return;
    setPendingImport(undefined);
    run(importDefense, { warId, source: source.value, scope });
  };

  return (
    <details className="rounded-card border-line bg-surface border p-4" open={Boolean(message)}>
      <summary className="heading cursor-pointer text-[15px] font-bold">
        Saved defenses and import ({savedList.length} saved)
      </summary>
      <div className="mt-3 flex flex-col gap-4">
        {sources.length === 0 ? (
          <p className="text-small text-fg-muted">
            Nothing to import yet. Plan a defense, then save it to reuse it in another war.
          </p>
        ) : (
          <div className="flex flex-col gap-2">
            <label className="text-small text-fg-muted flex flex-col gap-1">
              Import from
              <select
                className={inputClass}
                value={source?.value}
                onChange={(event) => setSourceValue(event.target.value)}
              >
                {sources.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.kind === "saved" ? "Saved: " : "War: "}
                    {s.label} · BG1 {s.counts[0]} · BG2 {s.counts[1]} · BG3 {s.counts[2]}
                  </option>
                ))}
              </select>
            </label>
            {canEdit && (
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  disabled={pending || available(String(battlegroup) as "1") === 0}
                  onClick={() => startImport(String(battlegroup) as "1" | "2" | "3")}
                >
                  <Download aria-hidden /> Import BG{battlegroup}
                </Button>
                <Button
                  size="sm"
                  variant="primary"
                  disabled={pending || available("all") === 0}
                  onClick={() => startImport("all")}
                >
                  <Download aria-hidden /> Import all
                </Button>
              </div>
            )}
          </div>
        )}

        {canEdit && (
          <div>
            <Button size="sm" onClick={() => setSaving(true)}>
              <Save aria-hidden /> Save current defense
            </Button>
          </div>
        )}

        {savedList.length > 0 && (
          <ul aria-label="Saved defenses" className="flex flex-col gap-1">
            {savedList.map((s) => (
              <li
                key={s.value}
                className="border-line flex items-center gap-2 rounded-md border px-3 py-2"
              >
                <span className="text-small min-w-0 flex-1 truncate">{s.label}</span>
                <span className="text-caption text-fg-muted tabular-nums">
                  {s.counts[0]}/{s.counts[1]}/{s.counts[2]}
                </span>
                {canEdit && (
                  <button
                    type="button"
                    aria-label={`Delete saved defense ${s.label}`}
                    onClick={() => setDeleting(s)}
                    className="text-fg-muted hover:text-danger cursor-pointer"
                  >
                    <Trash2 aria-hidden className="size-4" />
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}

        {message && (
          <p
            role={message.ok ? "status" : "alert"}
            className={message.ok ? "text-small" : "text-small text-danger"}
          >
            {message.text}
          </p>
        )}
      </div>

      <Dialog
        open={pendingImport !== undefined}
        onOpenChange={(open) => !open && setPendingImport(undefined)}
      >
        <DialogContent className="md:w-[min(92vw,440px)]">
          <div className="flex flex-col gap-4 p-5">
            <DialogTitle>Replace the current defense?</DialogTitle>
            <DialogDescription>
              {pendingImport &&
                `${replaced(pendingImport)} defenders already placed in ${pendingImport === "all" ? "this war" : `BG${pendingImport}`} will be replaced by “${source?.label}”.`}
            </DialogDescription>
            <div className="flex gap-2">
              <Button
                variant="danger"
                disabled={pending}
                onClick={() => pendingImport && doImport(pendingImport)}
              >
                Replace
              </Button>
              <DialogClose asChild>
                <Button>Cancel</Button>
              </DialogClose>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog
        open={saving}
        onOpenChange={(open) => {
          setSaving(open);
          if (!open) setName("");
        }}
      >
        <DialogContent className="md:w-[min(92vw,440px)]">
          <form
            onSubmit={(event) => {
              event.preventDefault();
              run(saveDefense, { warId, name }, () => {
                setSaving(false);
                setName("");
              });
            }}
            className="flex flex-col gap-4 p-5"
          >
            <DialogTitle>Save the current defense</DialogTitle>
            <DialogDescription>
              Saves the defenders of all three battlegroups of this war, to load into another war
              later.
            </DialogDescription>
            <input
              value={name}
              maxLength={60}
              autoFocus
              onChange={(event) => setName(event.target.value)}
              placeholder="Season 72 defense"
              aria-label="Name"
              className={inputClass}
            />
            {message && !message.ok && (
              <p role="alert" className="text-small text-danger">
                {message.text}
              </p>
            )}
            <div className="flex gap-2">
              <Button type="submit" variant="primary" disabled={pending || name.trim() === ""}>
                Save
              </Button>
              <DialogClose asChild>
                <Button>Cancel</Button>
              </DialogClose>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={deleting !== undefined}
        onOpenChange={(open) => !open && setDeleting(undefined)}
      >
        <DialogContent className="md:w-[min(92vw,440px)]">
          <div className="flex flex-col gap-4 p-5">
            <DialogTitle>Delete this saved defense?</DialogTitle>
            <DialogDescription>
              “{deleting?.label}” will be deleted. Wars are not touched.
            </DialogDescription>
            <div className="flex gap-2">
              <Button
                variant="danger"
                disabled={pending}
                onClick={() =>
                  deleting &&
                  run(deleteSavedDefense, { savedId: deleting.id }, () => setDeleting(undefined))
                }
              >
                <Trash2 aria-hidden /> Delete
              </Button>
              <DialogClose asChild>
                <Button>Cancel</Button>
              </DialogClose>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </details>
  );
}
