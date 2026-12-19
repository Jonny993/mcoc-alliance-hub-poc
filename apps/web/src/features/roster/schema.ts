import {
  MAX_ASCENSION,
  MAX_RANK,
  MAX_SIGNATURE,
  MAX_STARS,
  MIN_RANK,
  MIN_STARS,
} from "@mcoc/db/schema";
import { z } from "zod";

const id = z.coerce.number().int().positive();

const integerInRange = (label: string, min: number, max: number) =>
  z.coerce
    .number({ error: `${label} must be a number` })
    .int(`${label} must be a whole number`)
    .min(min, `${label} must be between ${min} and ${max}`)
    .max(max, `${label} must be between ${min} and ${max}`);

/** What the add / edit form sends. An empty signature field counts as 0. */
export const rosterInputSchema = z.object({
  /** Set when editing: the entry to change (its stars may change too). */
  entryId: id.optional(),
  memberId: id,
  championId: id,
  stars: integerInRange("Stars", MIN_STARS, MAX_STARS),
  rank: integerInRange("Rank", MIN_RANK, MAX_RANK),
  signature: integerInRange("Signature", 0, MAX_SIGNATURE),
  ascension: integerInRange("Ascension", 0, MAX_ASCENSION),
});

export type RosterInput = z.infer<typeof rosterInputSchema>;

export const rosterRemoveSchema = z.object({ entryId: id, memberId: id });

export const starOptions = Array.from(
  { length: MAX_STARS - MIN_STARS + 1 },
  (_, i) => MAX_STARS - i,
);
export const rankOptions = Array.from({ length: MAX_RANK - MIN_RANK + 1 }, (_, i) => MAX_RANK - i);
export const ascensionOptions = Array.from({ length: MAX_ASCENSION + 1 }, (_, i) => i);

export function ascensionLabel(ascension: number): string {
  return ascension > 0 ? `A${ascension}` : "None";
}

/** Star levels a champion can be owned at, highest first (all of them when `maxRarity` is empty). */
export function starOptionsFor(maxRarity: number | null): number[] {
  return starOptions.filter((value) => starsAllowed(value, maxRarity));
}

/** Whether a champion can be owned at that star level (`maxRarity` is empty when unknown). */
export function starsAllowed(stars: number, maxRarity: number | null): boolean {
  return maxRarity === null || stars <= maxRarity;
}

/** The rank a new entry starts with in the add dialog. */
export const DEFAULT_RANK = 4;

/** The signature a new entry starts with: most champions in a roster are maxed. */
export const DEFAULT_SIGNATURE = MAX_SIGNATURE;

/**
 * What the signature field shows after typing: digits only, no leading zeros, never above the
 * maximum ("555" becomes "200"). Empty stays empty so the field can be cleared.
 */
export function normalizeSignature(value: string): string {
  const digits = value.replace(/\D/g, "");
  if (digits === "") return "";
  return String(Math.min(MAX_SIGNATURE, Number(digits)));
}
