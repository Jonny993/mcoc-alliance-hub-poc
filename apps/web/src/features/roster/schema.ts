import {
  MAX_ASCENSION,
  MAX_RANK,
  MAX_SIGNATURE,
  MAX_STARS,
  MIN_RANK,
  MIN_STARS,
} from "@mcoc/db/schema";
import { z } from "zod";

import type { AscensionLimits } from "@/features/game/limits";

const id = z.coerce.number().int().positive();

const integerInRange = (label: string, min: number, max: number) =>
  z.coerce
    .number({ error: `${label} must be a number` })
    .int(`${label} must be a whole number`)
    .min(min, `${label} must be between ${min} and ${max}`)
    .max(max, `${label} must be between ${min} and ${max}`);

const rosterFields = z
  .object({
    /** Set when editing: the entry to change (its stars may change too). */
    entryId: id.optional(),
    memberId: id,
    championId: id,
    stars: integerInRange("Stars", MIN_STARS, MAX_STARS),
    rank: integerInRange("Rank", MIN_RANK, MAX_RANK),
    signature: integerInRange("Signature", 0, MAX_SIGNATURE),
    ascension: integerInRange("Ascension", 0, MAX_ASCENSION),
  })
  .refine((input) => input.rank <= maxRankFor(input.stars), {
    path: ["rank"],
    error: (issue) => {
      const stars = (issue.input as { stars: number }).stars;
      return `Rank must be between 1 and ${maxRankFor(stars)} for ${stars}★ champions`;
    },
  })
  .refine((input) => input.signature <= maxSignatureFor(input.stars), {
    path: ["signature"],
    error: (issue) => {
      const stars = (issue.input as { stars: number }).stars;
      return `Signature must be between 0 and ${maxSignatureFor(stars)} for ${stars}★ champions`;
    },
  });

/** What the add / edit form sends, checked against the configured ascension limits. */
export function rosterInputSchema(limits: AscensionLimits) {
  return rosterFields.refine((input) => input.ascension <= maxAscensionFor(input.stars, limits), {
    path: ["ascension"],
    error: (issue) => {
      const stars = (issue.input as { stars: number }).stars;
      const max = maxAscensionFor(stars, limits);
      return max === 0
        ? `${stars}★ champions cannot be ascended`
        : `${stars}★ champions can only be ascended up to A${max}`;
    },
  });
}

export type RosterInput = z.infer<typeof rosterFields>;

/** What the "verify" dialog sends: the entries to change and the values to set (blank = leave). */
export const rosterBulkSchema = z
  .object({
    memberId: id,
    entryIds: z.array(id).min(1, "Nothing to verify.").max(1000),
    rank: integerInRange("Rank", MIN_RANK, MAX_RANK).optional(),
    signature: integerInRange("Signature", 0, MAX_SIGNATURE).optional(),
    intent: z.enum(["apply", "confirm"]),
  })
  .refine(
    (input) =>
      input.intent === "confirm" || input.rank !== undefined || input.signature !== undefined,
    {
      path: ["rank"],
      error: "Choose a rank or a signature to set.",
    },
  );

export const rosterRemoveSchema = z.object({ entryId: id, memberId: id });

export const starOptions = Array.from(
  { length: MAX_STARS - MIN_STARS + 1 },
  (_, i) => MAX_STARS - i,
);
/**
 * Highest rank at a star level: 1★ R2, 2★ R3, 3★ R4, 4★ to 6★ R5, 7★ R6 (R6 is expected around
 * Christmas 2026).
 */
export function maxRankFor(stars: number): number {
  if (stars >= 7) return 6;
  if (stars >= 4) return 5;
  return stars + 1;
}

/** Ranks offered at a star level, highest first. */
export function rankOptionsFor(stars: number): number[] {
  const max = maxRankFor(stars);
  return Array.from({ length: max - MIN_RANK + 1 }, (_, i) => max - i);
}
/**
 * Highest ascension a champion can have at a star level. The levels for 4★ and above are set in Game
 * settings; lower rarities cannot be ascended. Whether a given champion can be ascended at all is
 * not in our data yet.
 */
export function maxAscensionFor(stars: number, limits: AscensionLimits): number {
  if (stars >= 7) return limits.sevenStar;
  if (stars >= 4) return limits.fourToSix;
  return 0;
}

/** Ascension levels offered at a star level, from 0 (none). */
export function ascensionOptionsFor(stars: number, limits: AscensionLimits): number[] {
  return Array.from({ length: maxAscensionFor(stars, limits) + 1 }, (_, i) => i);
}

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

/** The rank a new entry starts with: the maximum, except 7★ which starts at R4. */
export function defaultRankFor(stars: number): number {
  return stars >= 7 ? 4 : maxRankFor(stars);
}

/** Highest signature level: 99 up to 4★, 200 from 5★. */
export function maxSignatureFor(stars: number): number {
  return stars <= 4 ? 99 : MAX_SIGNATURE;
}

/**
 * What the signature field shows after typing: digits only, no leading zeros, never above the
 * maximum ("555" becomes "200"). Empty stays empty so the field can be cleared.
 */
export function normalizeSignature(value: string, max: number = MAX_SIGNATURE): string {
  const digits = value.replace(/\D/g, "");
  if (digits === "") return "";
  return String(Math.min(max, Number(digits)));
}
