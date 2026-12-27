/**
 * Reads the numbers out of the relic texts. The source writes a value that grows as `[8 - 12]`
 * and one that does not as `[2.25]`; a Statcast text has one sentence per side
 * ("Attacker: +[8 - 12]% Armor.Defender: +[12 - 18]% Armor.").
 */
export interface SideValue {
  side: string;
  min: number;
  max: number;
}

const RANGE = /\[(\d+(?:\.\d+)?)(?:\s*-\s*(\d+(?:\.\d+)?))?\]/;

function rangeOf(text: string): { min: number; max: number } | null {
  const [, first, second] = RANGE.exec(text) ?? [];
  if (first === undefined) return null;
  return { min: Number(first), max: Number(second ?? first) };
}

/** The value of a stat for the attacker and the defender; empty when the text has no sides. */
export function sideValues(description: string): SideValue[] {
  return [...description.matchAll(/(Attacker|Defender):([^[]*\[[^\]]+\])/g)].flatMap((match) => {
    const range = rangeOf(match[2] ?? "");
    return range && match[1] ? [{ side: match[1], ...range }] : [];
  });
}

/** The text as a player reads it: `+[8 - 16]% Prowess` becomes `+8–16% Prowess`. */
export function readableEffect(description: string): string {
  return description
    .replace(new RegExp(RANGE.source, "g"), (_, min: string, max?: string) =>
      max === undefined ? min : `${min}–${max}`,
    )
    .replace(/ {2,}/g, " ")
    .trim();
}

export const MAX_SIGNATURE = 200;

/**
 * The signature bonus of a Statcast by level (index 0 to 200), in percent, or null when the innate
 * ability is something else. The source gives the two ends, "[0.38 - 75]%": an even step per level
 * (75 / 200 = 0.375) gives exactly those two numbers. If a future relic does not fit that rule the
 * levels are spread evenly between its two ends instead.
 */
export function signatureBonus(innate: { description: string } | null): number[] | null {
  if (!innate || !/^increase other bonuses from this relic by/i.test(innate.description))
    return null;
  const range = rangeOf(innate.description);
  if (!range) return null;
  const step = range.max / MAX_SIGNATURE;
  const even = Math.abs(step - range.min) <= 0.0051;
  return Array.from({ length: MAX_SIGNATURE + 1 }, (_, level) => {
    if (level === 0) return 0;
    return even
      ? step * level
      : range.min + ((range.max - range.min) * (level - 1)) / (MAX_SIGNATURE - 1);
  });
}

/** Short names that fit a card on a phone; anything new keeps its full name. */
const SHORT_STATS: Record<string, string> = {
  "Critical Damage Rating": "Crit damage",
  "Critical Rating": "Crit rate",
  "Critical Resistance": "Crit resist",
  "Physical Resistance": "Physical resist",
  "Energy Resistance": "Energy resist",
  "Physical Penetration": "Physical pen",
  "Energy Penetration": "Energy pen",
  "Armor Penetration": "Armor pen",
  "Block Proficiency": "Block",
  "Special Damage": "Special damage",
};

export function shortStat(name: string): string {
  return SHORT_STATS[name] ?? name;
}

/** "5–7★" for rarities in a row, "3★ 6★" otherwise. */
export function rarityLabel(rarities: readonly number[]): string {
  const sorted = [...rarities].sort((a, b) => a - b);
  const first = sorted[0];
  const last = sorted.at(-1);
  if (first === undefined || last === undefined) return "";
  if (first === last) return `${first}★`;
  return last - first === sorted.length - 1
    ? `${first}–${last}★`
    : sorted.map((stars) => `${stars}★`).join(" ");
}

/** "13 Aug 2025", from an ISO day. */
export function releaseLabel(day: string): string {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}
