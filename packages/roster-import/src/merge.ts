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
  /** Silver stars, when a My Champions screenshot showed the card. Awakened is the same as a signature above 0. */
  awakened: boolean | null;
  /** Where rank and signature came from: read on a Battle Deck, or not on any screenshot (both null). */
  source: "battle-deck" | "my-champions";
  /** How many screenshots showed this card. */
  seen: number;
  /** What the user should look at before saving. */
  issues: CardIssue[];
}

/** A card the review screen should double check when the top guess is not clearly ahead. */
export const MIN_SCORE = 0.7;
export const MIN_MARGIN = 0.08;

/** The My Champions screen has no rank or signature; every other screen does. */
function showsRank(r: CardReading): boolean {
  return r.layout !== "my-champions";
}

function usable(r: CardReading): boolean {
  if (r.clipped) return false;
  return showsRank(r) ? r.rank !== null && r.signature !== null : true;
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
        // A screen that shows rank and signature beats one that does not.
        Number(showsRank(b)) - Number(showsRank(a)) ||
        Number(b.ascension !== null) - Number(a.ascension !== null) ||
        b.candidates[0]!.score - a.candidates[0]!.score,
    );
    const best = ranked[0]!;
    const issues: CardIssue[] = [];
    const readable = group.filter((r) => usable(r) && showsRank(r));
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
    // Ascension is on both screens: take it from whichever sighting could read it.
    const ascension = best.ascension ?? group.find((r) => r.ascension !== null)?.ascension ?? null;
    if (ascension === null && usable(best)) issues.push("ascension-unknown");
    cards.push({
      championId: first!.id,
      alternatives: best.candidates.slice(1).map((c) => c.id),
      stars: best.stars,
      rank: best.rank,
      signature: best.signature,
      ascension,
      awakened: group.find((r) => r.awakened != null)?.awakened ?? null,
      source: showsRank(best) ? "battle-deck" : "my-champions",
      seen: group.length,
      issues,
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
      awakened: r.awakened ?? null,
      source: showsRank(r) ? "battle-deck" : "my-champions",
      seen: 1,
      issues: ["unreadable"],
    });
  }
  return cards;
}
