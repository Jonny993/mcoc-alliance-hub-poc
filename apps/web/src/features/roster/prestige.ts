/** The player's prestige: the average of the 30 highest champion values. */
export const PRESTIGE_TOP = 30;

export interface PlayerPrestige {
  /** The average, rounded; null when no entry has a value. */
  value: number | null;
  /** Champions that count (at most 30). */
  counted: number;
  /** Entries with no prestige data, which are left out. */
  missing: number;
}

interface Valued {
  championId: number;
  prestige: number | null;
}

/**
 * A champion counts once, with its best version, so the same champion at two rarities does not fill
 * two of the 30 places.
 */
export function playerPrestige(entries: readonly Valued[]): PlayerPrestige {
  const best = new Map<number, number>();
  let missing = 0;
  for (const entry of entries) {
    if (entry.prestige === null) {
      missing += 1;
      continue;
    }
    best.set(entry.championId, Math.max(best.get(entry.championId) ?? 0, entry.prestige));
  }
  const top = [...best.values()].sort((a, b) => b - a).slice(0, PRESTIGE_TOP);
  if (top.length === 0) return { value: null, counted: 0, missing };
  const sum = top.reduce((total, value) => total + value, 0);
  return { value: Math.round(sum / top.length), counted: top.length, missing };
}

const numberFormat = new Intl.NumberFormat("en-US");

export function formatPrestige(value: number | null): string {
  return value === null ? "–" : numberFormat.format(value);
}
