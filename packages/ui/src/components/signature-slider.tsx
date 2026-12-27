"use client";

import type { ReactNode } from "react";

/** Picks a signature level: the level and what it gives on one line, the slider under it. */
export function SignatureSlider({
  level,
  max,
  onChange,
  value,
}: {
  level: number;
  max: number;
  onChange: (level: number) => void;
  /** What the level gives, on the right: a prestige, a bonus. */
  value?: ReactNode;
}) {
  return (
    <>
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-caption text-fg-muted">Signature {level}</span>
        <span aria-live="polite" className="text-accent-ink text-2xl font-bold tabular-nums">
          {value}
        </span>
      </div>
      <input
        type="range"
        aria-label="Signature level"
        min={0}
        max={max}
        step={1}
        value={level}
        onChange={(event) => onChange(Number(event.target.value))}
        className="accent-accent h-8 w-full cursor-pointer"
      />
    </>
  );
}
