"use client";

import type { WarResult } from "@mcoc/db/schema";
import { Button } from "@mcoc/ui/button";
import { useFreshResult } from "@mcoc/ui/lib/use-fresh-result";
import { FormDialog } from "@mcoc/ui/form-dialog";
import { DurationField, type Duration } from "@mcoc/ui/duration-field";
import { Timer } from "lucide-react";
import { useActionState, useState, useSyncExternalStore, useTransition } from "react";

import type { DefenseActionState } from "@/features/defense/actions";
import { Feedback, initial, submit } from "@/features/defense/season-forms";
import { formatTime } from "@/lib/clock";

import { recordResult, setTimeLeft } from "./actions";
import { remaining, timeLeft, timesFromRemaining } from "./rules";
import { warResultLabels } from "./types";

const onMinute = (change: () => void) => {
  const timer = window.setInterval(change, 15_000);
  return () => window.clearInterval(timer);
};

/** The current second, only in the browser: the server does not know the viewer's clock. */
const useNow = () =>
  useSyncExternalStore(
    onMinute,
    () => Math.floor(Date.now() / 1000) * 1000,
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

const day = new Intl.DateTimeFormat("en", { weekday: "short", day: "numeric", month: "short" });

/** Where the attack of the war in progress stands, and the way an officer corrects its end. */
export function AttackStatus({
  warId,
  startsAt,
  endsAt,
  confirmed,
  amPm,
  canEdit,
}: {
  warId: number;
  /** When the attack starts: an hour after matchmaking, unless a time was stored. */
  startsAt: Date | null;
  endsAt: Date | null;
  /** Whether an officer typed the time left; until then the end is the usual one. */
  confirmed: boolean;
  amPm: boolean;
  canEdit: boolean;
}) {
  const now = useNow();
  const [typing, setTyping] = useState(false);
  const [left, setLeft] = useState<Duration>({ days: 0, hours: 0, minutes: 0 });
  const [state, save, saving] = useActionState(
    async (previous: DefenseActionState, data: FormData) => {
      const result = await setTimeLeft(previous, data);
      if (result.ok) setTyping(false);
      return result;
    },
    initial,
  );
  const shown = useFreshResult(state, typing, initial);
  if (now === undefined) return null;
  const current = new Date(now);
  const remainingTime = endsAt ? timeLeft(endsAt, current) : null;
  const minutes = left.days * 1440 + left.hours * 60 + left.minutes;
  const preview = new Date(
    timesFromRemaining({ attackStartedAt: null }, 0, minutes, current).attackEndsAt,
  );
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <p className="text-small text-fg-muted">
        {endsAt === null || remainingTime === null ? (
          "The end of the attack is not set yet."
        ) : remainingTime === undefined ? (
          "The attack has ended."
        ) : !startsAt || startsAt <= current ? (
          <>
            Attack ends in <span className="text-fg font-semibold">{remainingTime}</span> (
            {at(endsAt, amPm)})
          </>
        ) : (
          <>
            Attack starts {at(startsAt, amPm)} · ends {at(endsAt, amPm)}
          </>
        )}
      </p>
      {canEdit && !confirmed && remainingTime !== undefined && (
        <Button
          size="sm"
          onClick={() => {
            // Start from what the page shows now, so a small correction is a small change.
            const left = endsAt && remaining(endsAt, new Date());
            setLeft(
              left
                ? {
                    days: Math.floor(left.hours / 24),
                    hours: left.hours % 24,
                    minutes: left.minutes,
                  }
                : { days: 0, hours: 0, minutes: 0 },
            );
            setTyping(true);
          }}
        >
          <Timer aria-hidden /> Set time left
        </Button>
      )}
      <FormDialog
        open={typing}
        onClose={() => setTyping(false)}
        title="Time left in the attack"
        description="As the game shows it now, for example 1d 6:38."
        pending={saving}
        feedback={!shown.ok && <Feedback state={shown} />}
        onSubmit={(event) => submit(event, save)}
      >
        <input type="hidden" name="warId" value={warId} />
        <DurationField value={left} onChange={setLeft} />
        {minutes > 0 && (
          <p className="text-small text-fg-muted">
            Ends {day.format(preview)},{" "}
            {formatTime(preview, Intl.DateTimeFormat().resolvedOptions().timeZone, amPm)}
          </p>
        )}
      </FormDialog>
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
