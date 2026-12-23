import type { AscensionLimits } from "@/features/game/limits";

import { defaultRankFor, maxAscensionFor, maxSignatureFor } from "./schema";

/** The two in-game screens a roster can be imported from. */
export type ImportSource = "battle-deck" | "my-champions";

/**
 * One champion read from a screenshot. A field is `null` when the screen does not show it (rank
 * and signature are only on the Battle Deck; "awakened" only on My Champions).
 */
export interface ImportedCard {
  source: ImportSource;
  championId: number;
  stars: number;
  rank: number | null;
  signature: number | null;
  /** Null when the badge could not be read. */
  ascension: number | null;
  /** Silver stars. In the game it is the same as a signature level above 0. */
  awakened: boolean | null;
}

/** What is saved for one roster entry, and which of its numbers are guesses. */
export interface RosterValues {
  rank: number;
  signature: number;
  ascension: number;
  rankEstimated: boolean;
  signatureEstimated: boolean;
}

/**
 * Combines a card read from a screenshot with what the roster already holds.
 *
 * - A Battle Deck card is the truth for rank and signature: it replaces whatever was there
 *   (estimates and earlier values alike) and clears the "to verify" flags.
 * - A My Champions card cannot see rank or signature. It never replaces a value that was typed or
 *   read; a new entry gets the defaults, flagged as estimated.
 * - Gold stars mean "not awakened", which is exactly signature 0, so that is read, not estimated.
 *   Silver stars mean the signature is above 0: a stored 0 is then wrong and is estimated again.
 * - Ascension is read on both screens and always replaces the stored value when it was read.
 */
export function mergeImportedCard(
  existing: RosterValues | null,
  card: ImportedCard,
  limits: AscensionLimits,
): RosterValues {
  const ascension = Math.min(
    maxAscensionFor(card.stars, limits),
    card.ascension ?? existing?.ascension ?? 0,
  );
  const maxSignature = maxSignatureFor(card.stars);

  let rank = existing?.rank ?? defaultRankFor(card.stars);
  let rankEstimated = existing?.rankEstimated ?? true;
  let signature = existing?.signature ?? maxSignature;
  let signatureEstimated = existing?.signatureEstimated ?? true;

  if (card.rank !== null) {
    rank = card.rank;
    rankEstimated = false;
  }
  if (card.signature !== null) {
    signature = Math.min(maxSignature, card.signature);
    signatureEstimated = false;
  } else if (card.awakened === false) {
    signature = 0;
    signatureEstimated = false;
  } else if (signature === 0 && card.awakened === true) {
    // The entry says "not awakened" but the stars say otherwise.
    signature = maxSignature;
    signatureEstimated = true;
  }
  return { rank, signature, ascension, rankEstimated, signatureEstimated };
}

/**
 * Merges the cards of one import that are about the same champion at the same star level (the
 * same card in two overlapping screenshots, or the same champion on both screens). For each field
 * the first value that was read wins, and a Battle Deck card is placed first.
 */
export function dedupeImportedCards(cards: readonly ImportedCard[]): ImportedCard[] {
  const ordered = [...cards].sort(
    (a, b) => Number(b.source === "battle-deck") - Number(a.source === "battle-deck"),
  );
  const merged = new Map<string, ImportedCard>();
  for (const card of ordered) {
    const key = `${card.championId}:${card.stars}`;
    const current = merged.get(key);
    if (!current) {
      merged.set(key, { ...card });
      continue;
    }
    current.rank ??= card.rank;
    current.signature ??= card.signature;
    current.ascension ??= card.ascension;
    current.awakened ??= card.awakened;
  }
  return [...merged.values()];
}

/** True when the entry has a number that nobody has confirmed yet. */
export function needsVerification(entry: {
  rankEstimated: boolean;
  signatureEstimated: boolean;
}): boolean {
  return entry.rankEstimated || entry.signatureEstimated;
}

/** A reviewed row of an import, as the server receives it. */
export interface ReviewedRow {
  stars: number;
  rank: number;
  signature: number;
  ascension: number;
  /** The number was not on a screenshot and the user did not change it. */
  rankEstimated: boolean;
  signatureEstimated: boolean;
  awakened: boolean | null;
}

/**
 * What to save for a reviewed row. A number the review marks as estimated does not replace
 * a number already in the roster (typed, read, or even an earlier guess); a number that was read or
 * that the user changed in the review does.
 */
export function resolveReviewedRow(
  existing: RosterValues | null,
  row: ReviewedRow,
  limits: AscensionLimits,
): RosterValues {
  const card: ImportedCard = {
    source: row.rankEstimated || row.signatureEstimated ? "my-champions" : "battle-deck",
    championId: 0,
    stars: row.stars,
    rank: row.rankEstimated ? null : row.rank,
    signature: row.signatureEstimated ? null : row.signature,
    ascension: row.ascension,
    awakened: row.signatureEstimated ? row.awakened : null,
  };
  return mergeImportedCard(existing, card, limits);
}
