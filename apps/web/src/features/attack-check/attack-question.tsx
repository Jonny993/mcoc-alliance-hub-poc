"use client";

import type { ReminderHours } from "@mcoc/db/schema";
import { Button } from "@mcoc/ui/button";
import { AlarmClock, Check, Clock } from "lucide-react";
import { useOptimistic, useState, useTransition } from "react";

import { setJoined } from "./actions";
import type { Answer } from "./rules";

/** Asks the player whether they joined the attack; once they did, one line that can be undone. */
export function AttackQuestion({
  warId,
  label,
  battlegroup,
  joined,
  everyHours,
  off,
}: {
  warId: number;
  /** "War 3". */
  label: string;
  /** The battlegroup of the player, also while another one is on screen. */
  battlegroup: number;
  joined: Answer;
  everyHours: ReminderHours;
  /** The player turned the reminder off. */
  off: boolean;
}) {
  const [answer, setAnswer] = useOptimistic(joined);
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();

  const change = (next: Answer) =>
    startTransition(async () => {
      setFailed(false);
      setAnswer(next);
      const saved = await setJoined({ warId, joined: next }).catch(() => false);
      if (!saved) setFailed(true);
    });

  const error = failed && (
    <p role="alert" className="text-small text-danger">
      The answer was not saved. Try again.
    </p>
  );

  if (answer === true) {
    return (
      <section
        aria-label="Attack check"
        className="border-line bg-surface rounded-card flex min-h-14 items-center gap-3 border px-4 py-2"
      >
        <Check aria-hidden className="text-success size-5 shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="text-small text-fg">You joined the attack</p>
          {error}
        </div>
        <Button size="sm" disabled={pending} onClick={() => change(null)}>
          Undo
        </Button>
      </section>
    );
  }

  const again = off ? "reminders are off" : `we ask again every ${everyHours} hours`;
  return (
    <section
      aria-label="Attack check"
      className="border-accent-ink bg-surface rounded-card flex flex-col gap-3 border p-4 md:flex-row md:items-center"
    >
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <AlarmClock aria-hidden className="text-accent-ink size-5 shrink-0" />
        <div className="min-w-0">
          <p className="text-body-strong text-fg">Did you join the attack?</p>
          <p className="text-small text-fg-muted">
            {label} · BG{battlegroup} · {again}
          </p>
          {error}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2 md:flex">
        <Button variant="primary" disabled={pending} onClick={() => change(true)}>
          <Check aria-hidden /> Yes, I am in
        </Button>
        <Button
          disabled={pending}
          aria-pressed={answer === false}
          className={answer === false ? "border-accent-ink text-accent-ink" : undefined}
          onClick={() => change(false)}
        >
          <Clock aria-hidden /> Not yet
        </Button>
      </div>
    </section>
  );
}
