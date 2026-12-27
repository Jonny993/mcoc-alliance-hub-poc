"use client";

import { REMINDER_HOURS, type ReminderHours } from "@mcoc/db/schema";
import { SwitchRow } from "@mcoc/ui/switch";
import { SegmentedControl } from "@mcoc/ui/tabs";
import { useState } from "react";

import { setReminderHours } from "@/features/attack-check/actions";

import { setKind } from "./actions";
import { kindTexts, type OptionalKind } from "./kinds";

/** What to receive. Each switch is saved at once, for every device of the account. */
export function KindSwitches({
  kinds,
  off,
  hours,
  amPm,
}: {
  kinds: OptionalKind[];
  off: string[];
  /** How often the attack reminder comes. */
  hours: ReminderHours;
  /** Times are written with AM and PM. */
  amPm: boolean;
}) {
  const texts = kindTexts(amPm);
  const [every, setEvery] = useState(hours);
  const [refused, setRefused] = useState(off);
  const [saving, setSaving] = useState<OptionalKind>();
  const [failed, setFailed] = useState(false);

  const change = async (kind: OptionalKind, on: boolean) => {
    const before = refused;
    setFailed(false);
    setSaving(kind);
    setRefused(on ? before.filter((entry) => entry !== kind) : [...before, kind]);
    const saved = await setKind(kind, on).catch(() => false);
    if (!saved) {
      setRefused(before);
      setFailed(true);
    }
    setSaving(undefined);
  };

  const changeHours = async (value: string) => {
    const before = every;
    const next = REMINDER_HOURS.find((entry) => String(entry) === value);
    if (!next || next === before) return;
    setFailed(false);
    setEvery(next);
    if (!(await setReminderHours(next).catch(() => false))) {
      setEvery(before);
      setFailed(true);
    }
  };

  return (
    <div>
      <div className="divide-line divide-y">
        {kinds.map((kind) => (
          <SwitchRow
            key={kind}
            {...texts[kind]}
            checked={!refused.includes(kind)}
            disabled={saving !== undefined && saving !== kind}
            onCheckedChange={(on) => void change(kind, on)}
          />
        ))}
      </div>
      {kinds.includes("attack-reminder") && !refused.includes("attack-reminder") && (
        <SegmentedControl
          label="How often to remind"
          value={String(every)}
          onValueChange={(value) => void changeHours(value)}
          items={REMINDER_HOURS.map((entry) => ({
            value: String(entry),
            label: `Every ${entry} h`,
          }))}
          className="mb-3"
        />
      )}
      {failed && (
        <p role="alert" className="text-small text-danger">
          The choice was not saved. Try again.
        </p>
      )}
    </div>
  );
}
