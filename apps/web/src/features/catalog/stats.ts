import { championStats } from "@mcoc/db/schema";

/** The stats shown in the champion details, in this order. */
export const STAT_DEFS = [
  { key: "attack", label: "Attack" },
  { key: "health", label: "Health" },
  { key: "critRate", label: "Crit rate" },
  { key: "critDamage", label: "Crit damage" },
  { key: "armor", label: "Armor" },
  { key: "block", label: "Block" },
  { key: "critResist", label: "Crit resist" },
  { key: "physicalResist", label: "Physical resist" },
  { key: "energyResist", label: "Energy resist" },
] as const;
type StatKey = (typeof STAT_DEFS)[number]["key"];

/** Column selection that matches `STAT_DEFS`. */
export const STAT_FIELDS = Object.fromEntries(
  STAT_DEFS.map(({ key }) => [key, championStats[key]]),
) as { [K in StatKey]: (typeof championStats)[K] };

export interface StatRow {
  label: string;
  value: number;
  /** 1 is the highest value among the champions that have this stat. */
  rank: number;
  total: number;
  /** The highest value of the stat, for the bar. */
  max: number;
}

type StatValues = { championId: number } & Record<StatKey, number>;

/**
 * The champion's stats with their rank among every champion that has a value for that stat.
 * Stats the champion does not have (zero) are left out, so the section shows only real numbers.
 */
export function statRows(all: readonly StatValues[], championId: number | undefined): StatRow[] {
  const mine = all.find((row) => row.championId === championId);
  if (!mine) return [];
  return STAT_DEFS.flatMap(({ key, label }) => {
    const value = mine[key];
    if (value <= 0) return [];
    const others = all.map((row) => row[key]).filter((other) => other > 0);
    return [
      {
        label,
        value,
        rank: others.filter((other) => other > value).length + 1,
        total: others.length,
        max: Math.max(...others),
      },
    ];
  });
}
