import type { CardReading } from "./types";

export type CardIssue =
  "unreadable" | "clipped" | "low-confidence" | "conflict" | "ascension-unknown";

export interface ImportedCard {
  /** Champion guess (best candidate) and the other options for the review screen. */
  championId: string | null;
  alternatives: string[];
  stars: number;
  rank: number | null;
  signature: number | null;
  ascension: number | null;
  /** How many screenshots showed this card. */
  seen: number;
  /** What the user should look at before saving. */
  issues: CardIssue[];
  /** The sighting the values come from (where the card was in its screenshot). */
  source: CardReading;
}

/** A card the review screen should double check when the top guess is not clearly ahead. */
export const MIN_SCORE = 0.7;
export const MIN_MARGIN = 0.08;

function usable(r: CardReading): boolean {
  return !r.clipped && r.rank !== null && r.signature !== null;
}

/**
 * Consecutive screenshots of a scrolling grid overlap, so the same card shows up
 * more than once. A card is identified by champion and rarity: the same champion at
 * another rarity is a different roster entry and is kept.
 */
export function mergeReadings(readings: CardReading[]): ImportedCard[] {
  const groups = new Map<string, CardReading[]>();
  const loose: CardReading[] = [];
  for (const r of readings) {
    const top = r.candidates[0];
    if (!top) {
      loose.push(r);
      continue;
    }
    const key = `${top.id}|${r.stars}`;
    groups.set(key, [...(groups.get(key) ?? []), r]);
  }

  const cards: ImportedCard[] = [];
  for (const group of groups.values()) {
    // Prefer fully readable sightings, then the most confident portrait match.
    const ranked = [...group].sort(
      (a, b) =>
        Number(usable(b)) - Number(usable(a)) ||
        Number(b.ascension !== null) - Number(a.ascension !== null) ||
        b.candidates[0]!.score - a.candidates[0]!.score,
    );
    const best = ranked[0]!;
    const issues: CardIssue[] = [];
    const readable = group.filter(usable);
    // A crest that could not be read is "unknown", not a disagreement.
    const distinct = new Set(
      readable
        .filter((r) => r.ascension !== null)
        .map((r) => `${r.rank}|${r.signature}|${r.ascension}`),
    );
    if (distinct.size > 1) issues.push("conflict");
    if (!usable(best)) issues.push(best.clipped ? "clipped" : "unreadable");
    const [first, second] = best.candidates;
    if (first!.score < MIN_SCORE || (second && first!.score - second.score < MIN_MARGIN))
      issues.push("low-confidence");
    if (best.ascension === null && usable(best)) issues.push("ascension-unknown");
    cards.push({
      championId: first!.id,
      alternatives: best.candidates.slice(1).map((c) => c.id),
      stars: best.stars,
      rank: best.rank,
      signature: best.signature,
      ascension: best.ascension,
      seen: group.length,
      issues,
      source: best,
    });
  }
  for (const r of loose) {
    cards.push({
      championId: null,
      alternatives: [],
      stars: r.stars,
      rank: r.rank,
      signature: r.signature,
      ascension: r.ascension,
      seen: 1,
      issues: ["unreadable"],
      source: r,
    });
  }
  return cards;
}
