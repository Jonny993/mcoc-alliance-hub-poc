import { similarity } from "./portrait-index";
import type { Candidate, CardReading } from "./types";

export type CardIssue =
  | "unreadable"
  | "clipped"
  | "low-confidence"
  | "conflict"
  | "ascension-unknown"
  | "ascension-doubt";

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
/**
 * Dimmed or partly covered art scores lower, but the right champion is still far ahead of the others. Without it in the
 * list, no other champion scored this high with this lead on more than 400 real cards (0.13 ahead at most).
 */
const CLEAR_SCORE = 0.55;
const CLEAR_MARGIN = 0.2;

function isClear(first: Candidate, second: Candidate | undefined): boolean {
  const margin = second ? first.score - second.score : Infinity;
  if (first.score >= MIN_SCORE) return margin >= MIN_MARGIN;
  return first.score >= CLEAR_SCORE && margin >= CLEAR_MARGIN;
}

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
const SAME_CARD = 0.8;
const SAME_ART = 0.35;
/** How far apart, in pixels, two sightings in the same column can be. */
const SAME_COLUMN = 14;

/** How sure we are that two sightings are one card (0 = not the same card). */
function sameCardScore(a: CardReading, b: CardReading): number {
  if (a.stars !== b.stars) return 0;
  const known = a.sourceIndex !== undefined && b.sourceIndex !== undefined;
  // One screenshot never shows the same card twice.
  if (known && a.sourceIndex === b.sourceIndex) return 0;
  const [ca, cb] = [a.candidates[0], b.candidates[0]];
  // The grid scrolls by whole rows, so one card always sits in the same column.
  if (known && Math.abs(a.box.x - b.box.x) > SAME_COLUMN) return 0;
  const art = similarity(a.fingerprint, b.fingerprint);
  // The same champion guessed twice is usually one card, unless the art clearly differs: then it is two
  // different cards the portrait index could not tell apart, and both must stay visible.
  if (ca && cb && ca.id === cb.id) {
    if (!known) return 1;
    return art >= SAME_ART ? 1 + art : 0;
  }
  if (!known) return 0;
  // Different guesses: only a faded sighting can be a misread of a clearer one. Two readable cards that were
  // recognised differently are different cards, and look-alike art (up to 0.64 measured) must not join them.
  if (usable(a) && usable(b)) return 0;
  return art >= SAME_CARD ? art : 0;
}

/** Cards of a row that must be the same in two screenshots before the whole row is taken to be the same. */
const SAME_ROW = 3;

/**
 * The grid scrolls by whole rows: when most cards of a row are those of a row of another screenshot, so are the others.
 * That finds the cards whose art is covered (the top row, half under the header) and was taken for another champion.
 */
function sameRowPairs(
  readings: CardReading[],
  isJoined: (i: number, j: number) => boolean,
): [number, number][] {
  const rows = new Map<string, number[]>();
  readings.forEach((r, i) => {
    if (r.sourceIndex === undefined) return;
    const near = [...rows.entries()].find(([, row]) => {
      const first = readings[row[0]!]!;
      return (
        first.sourceIndex === r.sourceIndex && Math.abs(first.box.y - r.box.y) < r.box.height / 2
      );
    });
    if (near) near[1].push(i);
    else rows.set(`${r.sourceIndex}|${i}`, [i]);
  });
  const all = [...rows.values()];
  const found: [number, number][] = [];
  for (const [n, a] of all.entries()) {
    for (const b of all.slice(n + 1)) {
      if (readings[a[0]!]!.sourceIndex === readings[b[0]!]!.sourceIndex) continue;
      const facing = a.flatMap((i) => {
        const j = b.find((k) => Math.abs(readings[i]!.box.x - readings[k]!.box.x) <= SAME_COLUMN);
        return j === undefined ? [] : [[i, j] as [number, number]];
      });
      const joined = facing.filter(([i, j]) => isJoined(i, j)).length;
      if (joined < SAME_ROW || joined * 2 < facing.length) continue;
      found.push(...facing.filter(([i, j]) => sameValues(readings[i]!, readings[j]!)));
    }
  }
  return found;
}

/** Nothing that was read on both cards differs. */
function sameValues(a: CardReading, b: CardReading): boolean {
  const same = (x: number | null, y: number | null) => x === null || y === null || x === y;
  return (
    a.stars === b.stars &&
    same(a.rank, b.rank) &&
    same(a.signature, b.signature) &&
    same(a.ascension, b.ascension)
  );
}

/**
 * Consecutive screenshots of a scrolling grid overlap, so the same card shows up more than once, sometimes
 * partly faded by the screen. Sightings are first joined by how the card looks (not by the champion
 * guessed, which can differ for a faded one), then by champion and rarity. The same champion at another
 * rarity is a different roster entry and is kept.
 */
export function mergeReadings(readings: CardReading[]): ImportedCard[] {
  // Join the surest pairs first, and never put two sightings of one screenshot in the same cluster: a chain of
  // look-alikes must not swallow a card that is really different.
  const parent = readings.map((_, i) => i);
  const find = (i: number): number => (parent[i] === i ? i : (parent[i] = find(parent[i]!)));
  const sources = readings.map((r) => new Set(r.sourceIndex === undefined ? [] : [r.sourceIndex]));
  const pairs: { i: number; j: number; score: number }[] = [];
  for (let i = 0; i < readings.length; i++) {
    for (let j = i + 1; j < readings.length; j++) {
      const score = sameCardScore(readings[i]!, readings[j]!);
      if (score > 0) pairs.push({ i, j, score });
    }
  }
  pairs.sort((x, y) => y.score - x.score);
  const join = (i: number, j: number) => {
    const [ri, rj] = [find(i), find(j)];
    if (ri === rj) return;
    if ([...sources[rj]!].some((source) => sources[ri]!.has(source))) return;
    parent[rj] = ri;
    for (const source of sources[rj]!) sources[ri]!.add(source);
  };
  for (const { i, j } of pairs) join(i, j);
  for (const [i, j] of sameRowPairs(readings, (a, b) => find(a) === find(b))) join(i, j);
  const clusters = new Map<number, CardReading[]>();
  readings.forEach((r, i) => clusters.set(find(i), [...(clusters.get(find(i)) ?? []), r]));

  const cards: ImportedCard[] = [];
  for (const group of clusters.values()) {
    // Who it is: the sighting the portrait matched most clearly. What it says: the best readable sighting.
    const identified = group.filter((r) => r.candidates.length > 0);
    // A readable sighting is a clean one: a faded one can match another champion with a high score.
    const identity = [...identified].sort(
      (a, b) =>
        Number(usable(b)) - Number(usable(a)) || b.candidates[0]!.score - a.candidates[0]!.score,
    )[0];
    const ranked = [...group].sort(
      (a, b) =>
        Number(usable(b)) - Number(usable(a)) ||
        // A screen that shows rank and signature beats one that does not.
        Number(showsRank(b)) - Number(showsRank(a)) ||
        // Digits read by their shapes beat what the text reader made of the line.
        Number(!!a.textRead) - Number(!!b.textRead) ||
        Number(b.ascension !== null) - Number(a.ascension !== null) ||
        (b.candidates[0]?.score ?? 0) - (a.candidates[0]?.score ?? 0),
    );
    const best = ranked[0]!;
    const issues: CardIssue[] = [];
    // A crest that could not be read is "unknown", not a disagreement.
    // What the text reader made of a line does not argue with digits read by their shapes.
    const readable = group.filter((r) => usable(r) && showsRank(r) && r.ascension !== null);
    const byShape = readable.filter((r) => !r.textRead);
    const distinct = new Set(
      (byShape.length > 0 ? byShape : readable).map(
        (r) => `${r.rank}|${r.signature}|${r.ascension}`,
      ),
    );
    if (distinct.size > 1) issues.push("conflict");
    if (!usable(best)) issues.push(best.clipped ? "clipped" : "unreadable");
    // Ascension is on both screens: take it from whichever sighting could read it.
    const ascension = best.ascension ?? group.find((r) => r.ascension !== null)?.ascension ?? null;
    if (ascension === null && usable(best)) issues.push("ascension-unknown");
    // One sighting that is sure of it is enough.
    const sure = group.some((r) => r.ascension === ascension && !r.ascensionDoubt);
    if (ascension !== null && !sure) issues.push("ascension-doubt");
    const candidates = identity?.candidates ?? [];
    const [first, second] = candidates;
    if (first && !isClear(first, second)) issues.push("low-confidence");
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
