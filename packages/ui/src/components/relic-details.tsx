"use client";

import { useState, type ReactNode } from "react";

import { focusTints } from "../lib/focus-tints";
import { Badge } from "./badge";
import { type ChampionClass } from "./champion-card";
import { IconChip } from "./effect-icon";
import { ProgressBar } from "./progress-bar";
import { SignatureSlider } from "./signature-slider";
import { SegmentedControl } from "./tabs";

const MAX_SIGNATURE = 200;

/** Up to two decimals, none when they are zero: "8", "17.33". */
const number = (value: number) => value.toLocaleString("en-US", { maximumFractionDigits: 2 });

function range(min: number, max: number): string {
  return min === max ? `${number(max)}%` : `${number(min)}–${number(max)}%`;
}

export interface RelicGrowthSide {
  /** "Attacker" or "Defender". */
  side: string;
  min: number;
  max: number;
}

export interface RelicGrowthStat {
  name: string;
  /** "Main stat" or "Second stat". */
  role: string;
  iconUrl?: string | undefined;
  /** The source's icon name: picks the colour. */
  icon?: string | undefined;
  /** The bonus in percent for each side, lowest and highest. */
  values: readonly RelicGrowthSide[];
}

/**
 * What a Statcast gives and how it grows: a side (attacker or defender), a signature level, and
 * the range of each stat with the signature bonus worked in. The bar runs up to the highest value
 * the stat can reach, so the slider shows how far there is to go.
 */
export function RelicGrowth({
  stats,
  signatureBonus,
}: {
  stats: readonly RelicGrowthStat[];
  /** Bonus in percent per signature level, index = level (0 to 200); null when the relic has none. */
  signatureBonus: readonly number[] | null;
}) {
  const sides = [...new Set(stats.flatMap((stat) => stat.values.map((value) => value.side)))];
  const [pickedSide, setSide] = useState(sides[0] ?? "");
  const [level, setLevel] = useState(0);
  if (stats.length === 0 || sides.length === 0) return null;
  const bonus = signatureBonus?.[level] ?? 0;
  const top = signatureBonus?.[MAX_SIGNATURE] ?? 0;
  const factor = 1 + bonus / 100;

  return (
    <div className="flex flex-col gap-3">
      {sides.length > 1 && (
        <SegmentedControl
          label="Side"
          items={sides.map((side) => ({ value: side, label: side }))}
          value={pickedSide}
          onValueChange={setSide}
        />
      )}
      <ul className="border-line divide-line rounded-card divide-y overflow-hidden border">
        {stats.map((stat) => {
          const value = stat.values.find((entry) => entry.side === pickedSide) ?? stat.values[0];
          if (!value) return null;
          const full = value.max * (1 + top / 100);
          const from = (value.min * factor) / full;
          const to = (value.max * factor) / full;
          return (
            <li key={`${stat.role}-${stat.name}`} className="flex flex-col gap-2 px-3 py-2.5">
              <div className="flex items-center gap-3">
                <IconChip
                  url={stat.iconUrl}
                  tint={stat.icon ? focusTints[stat.icon] : undefined}
                  className="size-8"
                />
                <span className="min-w-0 flex-1">
                  <span className="text-control text-fg block">{stat.name}</span>
                  <span className="text-caption text-fg-muted block">{stat.role}</span>
                </span>
                <span
                  aria-live="polite"
                  className="text-body-strong text-fg shrink-0 text-right tabular-nums"
                >
                  +{range(value.min * factor, value.max * factor)}
                </span>
              </div>
              <span aria-hidden className="bg-surface-2 rounded-pill relative block h-1.5">
                <span
                  className="rounded-pill bg-accent absolute inset-y-0 block min-w-1.5"
                  style={{
                    left: value.min === value.max ? 0 : `${from * 100}%`,
                    right: `${(1 - to) * 100}%`,
                  }}
                />
              </span>
            </li>
          );
        })}
      </ul>
      {signatureBonus && (
        <div className="border-line bg-surface-2 rounded-card flex flex-col gap-2 border p-3">
          <SignatureSlider
            level={level}
            max={MAX_SIGNATURE}
            onChange={setLevel}
            value={level === 0 ? "No bonus" : `+${number(bonus)}%`}
          />
          <p className="text-caption text-fg-muted">
            <Badge tone="outline" className="mr-1.5">
              Estimate
            </Badge>
            Only the first and the last signature level are known; the levels in between are worked
            out in even steps, and the bonus is applied to the values above.
          </p>
        </div>
      )}
      {stats.some((stat) => stat.values.some((value) => value.min !== value.max)) && (
        <p className="text-caption text-fg-muted">
          Lowest and highest value of each stat. Which rarity and rank gives which value is not
          known.
        </p>
      )}
    </div>
  );
}

export interface RelicRank {
  stars: number;
  rank: number;
  /** Null when nobody has reported it yet. */
  value: number | null;
}

/** Prestige per rarity and rank at signature 200, lowest first, with what each step adds. */
export function RelicRanks({
  ranks,
  championClass,
}: {
  ranks: readonly RelicRank[];
  championClass?: ChampionClass | null | undefined;
}) {
  const known = ranks.flatMap((entry) => entry.value ?? []);
  if (known.length === 0) return null;
  const max = Math.max(...known);
  return (
    <div className="flex flex-col gap-2">
      <ul className="border-line divide-line rounded-card divide-y overflow-hidden border">
        {ranks.map((entry, index) => {
          const before = ranks[index - 1]?.value;
          const label = `${entry.stars}★ R${entry.rank}`;
          return (
            <li
              key={label}
              className="grid min-h-11 grid-cols-[3.5rem_minmax(0,1fr)_auto_3.25rem] items-center gap-3 px-3 py-2"
            >
              <span className="text-control text-fg">{label}</span>
              {entry.value === null ? (
                <span className="text-control text-fg-muted col-span-3 text-right">
                  Not known yet
                </span>
              ) : (
                <>
                  <ProgressBar
                    value={entry.value}
                    max={max}
                    label={`Prestige at ${label}`}
                    championClass={championClass ?? undefined}
                  />
                  <span className="text-body-strong text-fg text-right tabular-nums">
                    {entry.value.toLocaleString("en-US")}
                  </span>
                  <span className="text-caption text-success text-right tabular-nums">
                    {before != null && entry.value > before
                      ? `+${(entry.value - before).toLocaleString("en-US")}`
                      : ""}
                  </span>
                </>
              )}
            </li>
          );
        })}
      </ul>
      <p className="text-caption text-fg-muted">At signature 200.</p>
    </div>
  );
}

export interface EffectSpec {
  name: string;
  /** What it does, in full. */
  description: ReactNode;
  iconUrl?: string | undefined;
  /** On the right of the name, for example "9 of 15 pick it". */
  note?: string | undefined;
}

/**
 * Effects with their text in sight, one per row: icon, name, what it does. For the few effects of
 * a relic; the many abilities of a champion use `DetailsTiles`, which open on tap.
 */
export function EffectList({
  effects,
  championClass,
  label,
}: {
  effects: readonly EffectSpec[];
  championClass?: ChampionClass | null | undefined;
  label?: string;
}) {
  if (effects.length === 0) return null;
  return (
    <ul
      aria-label={label}
      className="border-line divide-line rounded-card divide-y overflow-hidden border"
    >
      {effects.map((effect) => (
        <li key={effect.name} className="flex gap-3 px-3 py-2.5">
          <IconChip url={effect.iconUrl} championClass={championClass} className="size-8" />
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <div className="flex min-h-8 items-center justify-between gap-3">
              <span className="text-control text-fg font-semibold">{effect.name}</span>
              {effect.note && (
                <span className="text-caption text-fg-muted shrink-0 tabular-nums">
                  {effect.note}
                </span>
              )}
            </div>
            {effect.description && (
              <div className="text-control text-fg-muted flex flex-col gap-1">
                {effect.description}
              </div>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
