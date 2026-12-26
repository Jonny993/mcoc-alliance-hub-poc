import { championStats } from "@mcoc/db/schema";

/**
 * The stats shown in the champion details, in this order. `icon` is the file name of the
 * mcoc.gg icon (`gg-icons/<icon>.svg`), the same names `@mcoc/game-data` downloads.
 */
export const STAT_DEFS = [
  { key: "attack", label: "Attack", icon: "attackstat" },
  { key: "health", label: "Health", icon: "health" },
  { key: "critRate", label: "Crit rate", icon: "precision" },
  { key: "critDamage", label: "Crit damage", icon: "cruelty" },
  { key: "armor", label: "Armor", icon: "armor" },
  { key: "block", label: "Block", icon: "protection" },
  { key: "critResist", label: "Crit resist", icon: "resistance" },
  { key: "physicalResist", label: "Physical resist", icon: "physicalresist" },
  { key: "energyResist", label: "Energy resist", icon: "energyresist" },
] as const;
type StatKey = (typeof STAT_DEFS)[number]["key"];

const TOWER_ICON = "tower";

/** Column selection that matches `STAT_DEFS`, plus the tower rating. */
export const STAT_FIELDS = {
  ...(Object.fromEntries(STAT_DEFS.map(({ key }) => [key, championStats[key]])) as {
    [K in StatKey]: (typeof championStats)[K];
  }),
  tower: championStats.tower,
};

export type StatTone = "top" | "good" | "mid" | "low" | "bad";

export interface StatRow {
  label: string;
  /** File name of the icon; the page turns it into a URL. */
  icon: string;
  value: number;
  /** 1 is the highest value among the champions that have this stat; none for the tower rating. */
  rank?: number;
  total?: number;
  /** The highest value of the stat, for the bar. */
  max: number;
  /** How full the bar is (0 to 1), from the rank, and the colour tier of the bar and the rank. */
  fill: number;
  tone: StatTone;
  /** Shown in the badge instead of the rank ("+35"). */
  badge?: string;
}

type StatValues = { championId: number; tower: number | null } & Record<StatKey, number>;

/** Colour tier of a share of the field, as mcoc.gg draws it (best first). */
export function toneOf(percent: number): StatTone {
  if (percent > 90) return "top";
  if (percent > 80) return "good";
  if (percent > 60) return "mid";
  if (percent > 40) return "low";
  return "bad";
}

/**
 * The champion's stats with their rank among every champion that has a value for that stat.
 * The bar fills by rank, not by value: 1 minus how far down the order the champion is, over the
 * number of different values plus ten (the mcoc.gg rule), so a few outliers do not flatten it.
 * Stats the champion does not have (zero) are left out, so the section shows only real numbers.
 */
export function statRows(all: readonly StatValues[], championId: number | undefined): StatRow[] {
  const mine = all.find((row) => row.championId === championId);
  if (!mine) return [];
  const rows = STAT_DEFS.flatMap(({ key, label, icon }): StatRow[] => {
    const value = mine[key];
    if (value <= 0) return [];
    const others = all.map((row) => row[key]).filter((other) => other > 0);
    const rank = others.filter((other) => other > value).length + 1;
    const unique = new Set(others).size + 10;
    const percent = ((unique + 1 - rank) / unique) * 100;
    return [
      {
        label,
        icon,
        value,
        rank,
        total: others.length,
        max: Math.max(...others),
        fill: Math.min(1, Math.max(0, percent / 100)),
        tone: toneOf(percent),
      },
    ];
  });
  if (mine.tower) {
    const tone: StatTone = mine.tower >= 40 ? "top" : mine.tower >= 35 ? "good" : "mid";
    rows.push({
      label: "Towers rating",
      icon: TOWER_ICON,
      value: mine.tower,
      max: 40,
      fill: mine.tower / 40,
      tone,
      badge: `+${mine.tower}`,
    });
  }
  return rows;
}
