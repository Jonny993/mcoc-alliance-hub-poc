"use client";

import { cn } from "../lib/cn";
import { Input, NativeSelect } from "./input";

export interface Duration {
  days: number;
  hours: number;
  minutes: number;
}

const range = (count: number) => Array.from({ length: count }, (_, index) => index);

/**
 * A length of time as the game shows it ("1d 6:38"): days, hours and minutes picked from lists, so
 * nothing outside the range can be typed and the phone opens no keyboard. The three selects are
 * form fields named `days`, `hours` and `minutes`.
 */
export function DurationField({
  value,
  onChange,
  maxDays = 2,
  className,
}: {
  value: Duration;
  onChange: (value: Duration) => void;
  /** The most days to choose, 2 for the 48 hours of an attack. */
  maxDays?: number;
  className?: string;
}) {
  const part = (key: keyof Duration, label: string, count: number) => (
    <label className="text-small text-fg-muted flex min-w-0 flex-col gap-1.5">
      {label}
      <NativeSelect
        name={key}
        value={value[key]}
        onChange={(event) => onChange({ ...value, [key]: Number(event.target.value) })}
      >
        {range(count).map((option) => (
          <option key={option} value={option}>
            {key === "minutes" ? String(option).padStart(2, "0") : option}
          </option>
        ))}
      </NativeSelect>
    </label>
  );
  return (
    <div data-slot="duration-field" className={cn("grid grid-cols-3 gap-3", className)}>
      {part("days", "Days", maxDays + 1)}
      {part("hours", "Hours", 24)}
      {part("minutes", "Minutes", 60)}
    </div>
  );
}

export interface DayOption {
  /** What the form sends, such as 2026-12-28. */
  value: string;
  label: string;
}

/**
 * A day picked from a short list next to a time of day: the day is visible, so a time that falls
 * on the wrong one cannot go unnoticed. The fields are named `day` and `time`.
 */
export function DayTimeField({
  days,
  day,
  time,
  onChange,
  className,
}: {
  days: readonly DayOption[];
  day: string;
  time: string;
  onChange: (value: { day: string; time: string }) => void;
  className?: string;
}) {
  return (
    <div data-slot="day-time-field" className={cn("grid grid-cols-[1.4fr_1fr] gap-3", className)}>
      <NativeSelect
        name="day"
        aria-label="Day"
        value={day}
        onChange={(event) => onChange({ day: event.target.value, time })}
      >
        {days.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </NativeSelect>
      <Input
        type="time"
        name="time"
        aria-label="Time"
        value={time}
        onChange={(event) => onChange({ day, time: event.target.value })}
      />
    </div>
  );
}
