import { similarity } from "./portrait-index";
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
/** Two sightings of the same card: same rarity, same column, same art (one may be darkened by the screen's fade). */
const SAME_CARD = 0.6;
const SAME_ART = 0.35;

function sameCard(a: CardReading, b: CardReading): boolean {
  if (a.stars !== b.stars) return false;
  const [ca, cb] = [a.candidates[0], b.candidates[0]];
  // The same champion guessed twice is usually one card, unless the art clearly differs: then it is two
  // different cards the portrait index could not tell apart, and both must stay visible.
  if (ca && cb && ca.id === cb.id) {
    if (a.sourceIndex === undefined || b.sourceIndex === undefined) return true;
    return similarity(a.fingerprint, b.fingerprint) >= SAME_ART;
  }
  if (a.sourceIndex === undefined || b.sourceIndex === undefined || a.sourceIndex === b.sourceIndex)
    return false;
  if (Math.abs(a.box.x - b.box.x) > 14) return false;
  return similarity(a.fingerprint, b.fingerprint) >= SAME_CARD;
}

/**
 * Consecutive screenshots of a scrolling grid overlap, so the same card shows up more than once, sometimes
 * partly faded by the screen. Sightings are first joined by how the card looks (not by the champion
 * guessed, which can differ for a faded one), then by champion and rarity. The same champion at another
 * rarity is a different roster entry and is kept.
 */
export function mergeReadings(readings: CardReading[]): ImportedCard[] {
  // Union-find over sightings that look like the same card.
  const parent = readings.map((_, i) => i);
  const find = (i: number): number => (parent[i] === i ? i : (parent[i] = find(parent[i]!)));
  for (let i = 0; i < readings.length; i++) {
    for (let j = i + 1; j < readings.length; j++) {
      if (sameCard(readings[i]!, readings[j]!)) parent[find(j)] = find(i);
    }
  }
  const clusters = new Map<number, CardReading[]>();
  readings.forEach((r, i) => clusters.set(find(i), [...(clusters.get(find(i)) ?? []), r]));

  const cards: ImportedCard[] = [];
  for (const group of clusters.values()) {
    // Who it is: the sighting the portrait matched most clearly. What it says: the best readable sighting.
    const identified = group.filter((r) => r.candidates.length > 0);
    const identity = [...identified].sort(
      (a, b) => b.candidates[0]!.score - a.candidates[0]!.score,
    )[0];
    const ranked = [...group].sort(
      (a, b) =>
        Number(usable(b)) - Number(usable(a)) ||
        // A screen that shows rank and signature beats one that does not.
        Number(showsRank(b)) - Number(showsRank(a)) ||
        Number(b.ascension !== null) - Number(a.ascension !== null) ||
        (b.candidates[0]?.score ?? 0) - (a.candidates[0]?.score ?? 0),
    );
    const best = ranked[0]!;
    const issues: CardIssue[] = [];
    // A crest that could not be read is "unknown", not a disagreement.
    const distinct = new Set(
      group
        .filter((r) => usable(r) && showsRank(r) && r.ascension !== null)
        .map((r) => `${r.rank}|${r.signature}|${r.ascension}`),
    );
    if (distinct.size > 1) issues.push("conflict");
    if (!usable(best)) issues.push(best.clipped ? "clipped" : "unreadable");
    // Ascension is on both screens: take it from whichever sighting could read it.
    const ascension = best.ascension ?? group.find((r) => r.ascension !== null)?.ascension ?? null;
    if (ascension === null && usable(best)) issues.push("ascension-unknown");
    const candidates = identity?.candidates ?? [];
    const [first, second] = candidates;
    if (first && (first.score < MIN_SCORE || (second && first.score - second.score < MIN_MARGIN))) {
      issues.push("low-confidence");
    }
    cards.push({
      championId: first?.id ?? null,
      alternatives: candidates.slice(1).map((c) => c.id),
      stars: best.stars,
      rank: best.rank,
      signature: best.signature,
      ascension,
      awakened: group.find((r) => r.awakened != null)?.awakened ?? null,
      seen: group.length,
      issues: first ? issues : [...issues, "unreadable"],
      source: identity ?? best,
    });
  }
  return cards;
}
