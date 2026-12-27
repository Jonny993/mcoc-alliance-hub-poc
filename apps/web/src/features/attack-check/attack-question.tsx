"use client";

import type { ReminderHours } from "@mcoc/db/schema";
import { Button } from "@mcoc/ui/button";
import { cn } from "@mcoc/ui/lib/cn";
import { AlarmClock, Check, Clock } from "lucide-react";
import { useOptimistic, useState, useTransition } from "react";

import { setJoined } from "./actions";
import { nextReminderText, type Answer } from "./rules";

/** Asks the player whether they joined the attack; once they did, one line that can be undone. */
export function AttackQuestion({
  warId,
  label,
  battlegroup,
  joined,
  everyHours,
  off,
  endsAt,
  next,
  amPm,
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
  endsAt: number;
  /** When we ask again, after a "Not yet". */
  next: string;
  /** Times are written with AM and PM. */
  amPm: boolean;
}) {
  const [{ answer, again }, setShown] = useOptimistic({ answer: joined, again: next });
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();

  // The card changes with the tap. A second tap waits for the first, without greying the buttons.
  const change = (value: Answer) => {
    if (pending) return;
    const now = Date.now();
    const { timeZone } = Intl.DateTimeFormat().resolvedOptions();
    startTransition(async () => {
      setFailed(false);
      setShown({
        answer: value,
        again: nextReminderText({ askedAt: now, everyHours, timeZone, endsAt }, now, amPm),
      });
      const saved = await setJoined({ warId, joined: value }).catch(() => false);
      if (!saved) setFailed(true);
    });
  };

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
        <Button size="sm" onClick={() => change(null)}>
          Undo
        </Button>
      </section>
    );
  }

  const notYet = answer === false;
  const reminder = notYet ? again : `we ask again every ${everyHours} hours`;
  return (
    <section
      aria-label="Attack check"
      className={cn(
        "bg-surface rounded-card flex flex-col gap-3 border p-4 md:flex-row md:items-center",
        notYet ? "border-line" : "border-accent-ink",
      )}
    >
      <div className="flex min-w-0 flex-1 items-center gap-3">
        {notYet ? (
          <Clock aria-hidden className="text-accent-ink size-5 shrink-0" />
        ) : (
          <AlarmClock aria-hidden className="text-accent-ink size-5 shrink-0" />
        )}
        <div className="min-w-0" aria-live="polite">
          <p className="text-body-strong text-fg">
            {notYet ? "Got it, not in yet" : "Did you join the attack?"}
          </p>
          <p className="text-small text-fg-muted">
            {label} · BG{battlegroup} · {off ? "reminders are off" : reminder}
          </p>
          {error}
        </div>
      </div>
      {/* The same height in both cases: nothing below moves. */}
      <div className={notYet ? "grid md:flex" : "grid grid-cols-2 gap-2 md:flex"}>
        <Button variant="primary" onClick={() => change(true)}>
          <Check aria-hidden /> {notYet ? "I am in now" : "Yes, I am in"}
        </Button>
        {!notYet && (
          <Button onClick={() => change(false)}>
            <Clock aria-hidden /> Not yet
          </Button>
        )}
      </div>
    </section>
  );
}
