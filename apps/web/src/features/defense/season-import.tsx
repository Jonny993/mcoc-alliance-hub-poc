"use client";

import { Button } from "@mcoc/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@mcoc/ui/dialog";
import { NativeSelect } from "@mcoc/ui/input";
import { Download } from "lucide-react";
import { useState, useTransition } from "react";

import { importDefense } from "./actions";
import { seasonLabel, type SeasonView } from "./types";

type Scope = "all" | "1" | "2" | "3";

/**
 * Copies the defense of another season into the open one, for the battlegroup on screen or for all
 * three. Replacing existing defenders asks for confirmation first.
 */
export function SeasonImport({
  seasonId,
  battlegroup,
  sources,
  counts,
  targetCounts,
}: {
  seasonId: number;
  battlegroup: number;
  /** Other seasons, newest first (the previous one first). */
  sources: readonly SeasonView[];
  /** Defenders per battlegroup of every season (index 0 is BG1). */
  counts: Readonly<Record<number, readonly [number, number, number]>>;
  /** Defenders already in the open season, per battlegroup. */
  targetCounts: readonly [number, number, number];
}) {
  const [sourceId, setSourceId] = useState(sources[0]?.id);
  const [confirm, setConfirm] = useState<Scope | undefined>();
  const [message, setMessage] = useState<{ ok: boolean; text: string } | undefined>();
  const [pending, startTransition] = useTransition();

  const source = sources.find((s) => s.id === sourceId) ?? sources[0];
  if (!source) return null;
  const sourceCounts = counts[source.id] ?? [0, 0, 0];

  const sum = (values: readonly number[]) => values.reduce((a, b) => a + b, 0);
  const inSource = (scope: Scope) =>
    scope === "all" ? sum(sourceCounts) : sourceCounts[Number(scope) - 1]!;
  const replaced = (scope: Scope) =>
    scope === "all" ? sum(targetCounts) : targetCounts[Number(scope) - 1]!;

  const run = (scope: Scope) => {
    setConfirm(undefined);
    const data = new FormData();
    data.set("seasonId", String(seasonId));
    data.set("sourceSeasonId", String(source.id));
    data.set("scope", scope);
    startTransition(async () => {
      const result = await importDefense({ ok: false }, data);
      setMessage(result.message ? { ok: result.ok, text: result.message } : undefined);
    });
  };
  const start = (scope: Scope) => (replaced(scope) > 0 ? setConfirm(scope) : run(scope));
  const here = String(battlegroup) as Scope;

  return (
    <section
      aria-label="Import defense"
      className="rounded-card border-line bg-surface flex flex-col gap-2 border p-4"
    >
      <label className="text-small text-fg-muted flex flex-col gap-1">
        Import the defense of
        <NativeSelect
          value={source.id}
          onChange={(event) => setSourceId(Number(event.target.value))}
        >
          {sources.map((s) => {
            const c = counts[s.id] ?? [0, 0, 0];
            return (
              <option key={s.id} value={s.id}>
                {seasonLabel(s)} · BG1 {c[0]} · BG2 {c[1]} · BG3 {c[2]}
              </option>
            );
          })}
        </NativeSelect>
      </label>
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          loading={pending}
          disabled={inSource(here) === 0}
          onClick={() => start(here)}
        >
          <Download aria-hidden /> Import BG{battlegroup}
        </Button>
        <Button
          size="sm"
          variant="primary"
          loading={pending}
          disabled={inSource("all") === 0}
          onClick={() => start("all")}
        >
          <Download aria-hidden /> Import all
        </Button>
      </div>
      {message && (
        <p
          role={message.ok ? "status" : "alert"}
          className={message.ok ? "text-small" : "text-small text-danger"}
        >
          {message.text}
        </p>
      )}

      <Dialog open={confirm !== undefined} onOpenChange={(open) => !open && setConfirm(undefined)}>
        <DialogContent className="md:w-[min(92vw,440px)]">
          <div className="flex flex-col gap-4 p-5">
            <DialogTitle>Replace the current defense?</DialogTitle>
            <DialogDescription>
              {confirm &&
                `${replaced(confirm)} defenders already placed in ${confirm === "all" ? "this season" : `BG${confirm}`} will be replaced by the defense of ${seasonLabel(source)}.`}
            </DialogDescription>
            <div className="flex gap-2">
              <Button variant="danger" loading={pending} onClick={() => confirm && run(confirm)}>
                Replace
              </Button>
              <DialogClose asChild>
                <Button>Cancel</Button>
              </DialogClose>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}
