"use client";

import type { WarResult } from "@mcoc/db/schema";
import { Button } from "@mcoc/ui/button";
import { Swords } from "lucide-react";
import { useState, useSyncExternalStore, useTransition } from "react";

import type { DefenseActionState } from "@/features/defense/actions";
import { formatTime } from "@/lib/clock";

import { recordResult, startAttack } from "./actions";
import { timeLeft } from "./rules";
import { warResultLabels } from "./types";

const onMinute = (change: () => void) => {
  const timer = window.setInterval(change, 15_000);
  return () => window.clearInterval(timer);
};

/** The current minute, only in the browser: the server does not know the viewer's clock. */
const useNow = () =>
  useSyncExternalStore(
    onMinute,
    () => Math.floor(Date.now() / 60_000) * 60_000,
    () => undefined,
  );

function useAction() {
  const [error, setError] = useState<string | undefined>();
  const [pending, startTransition] = useTransition();
  const run = (action: () => Promise<DefenseActionState>) =>
    startTransition(async () => {
      const result = await action();
      setError(result.ok ? undefined : result.message);
    });
  return { error, pending, run };
}

const weekday = new Intl.DateTimeFormat("en", { weekday: "short" });

/** "Sun 22:00", or "Sun 10:00 PM", on the reader's own clock. */
const at = (time: Date, amPm: boolean) =>
  `${weekday.format(time)} ${formatTime(time, Intl.DateTimeFormat().resolvedOptions().timeZone, amPm)}`;

/** Where the attack of the war in progress stands, and the button an officer starts it with. */
export function AttackStatus({
  warId,
  startedAt,
  endsAt,
  amPm,
  canEdit,
}: {
  warId: number;
  startedAt: Date | null;
  endsAt: Date;
  amPm: boolean;
  canEdit: boolean;
}) {
  const now = useNow();
  const { error, pending, run } = useAction();
  if (now === undefined) return null;
  const left = timeLeft(endsAt, new Date(now));
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <p className="text-small text-fg-muted">
        {left === undefined ? (
          "The attack has ended."
        ) : startedAt ? (
          <>
            Attack ends in <span className="text-fg font-semibold">{left}</span> ({at(endsAt, amPm)}
            )
          </>
        ) : (
          <>Attack not started · ends by {at(endsAt, amPm)}</>
        )}
      </p>
      {canEdit && !startedAt && left !== undefined && (
        <Button
          size="sm"
          variant="primary"
          loading={pending}
          onClick={() => run(() => startAttack(warId))}
        >
          <Swords aria-hidden /> Attack started
        </Button>
      )}
      {error && (
        <p role="alert" className="text-small text-danger basis-full">
          {error}
        </p>
      )}
    </div>
  );
}

/** Asks the first officer who enters after a war ended how it went. */
export function ResultPrompt({ warId, label }: { warId: number; label: string }) {
  const { error, pending, run } = useAction();
  return (
    <section
      aria-label="War result"
      className="border-accent-ink bg-surface rounded-card flex flex-col gap-3 border p-4 md:flex-row md:items-center"
    >
      <p className="text-body-strong text-fg min-w-0 flex-1">{label} is over. How did it go?</p>
      <div className="grid grid-cols-3 gap-2">
        {(Object.keys(warResultLabels) as WarResult[]).map((result) => (
          <Button
            key={result}
            size="sm"
            disabled={pending}
            onClick={() => run(() => recordResult(warId, result))}
          >
            {warResultLabels[result]}
          </Button>
        ))}
      </div>
      {error && (
        <p role="alert" className="text-small text-danger">
          {error}
        </p>
      )}
    </section>
  );
}
