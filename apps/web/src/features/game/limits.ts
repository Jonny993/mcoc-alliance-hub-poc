import { MAX_ASCENSION } from "@mcoc/db/schema";
import { z } from "zod";

/**
 * Game rules that change when the game adds levels. The hub admin edits them in Game settings, so a
 * new level needs no release. They apply to every alliance.
 */
export interface AscensionLimits {
  /** Highest ascension of a 7★ champion. */
  sevenStar: number;
  /** Highest ascension of a 4★, 5★ or 6★ champion. Lower rarities cannot be ascended. */
  fourToSix: number;
}

/** What applies until the hub admin saves something else. */
export const defaultAscensionLimits: AscensionLimits = { sevenStar: 4, fourToSix: 1 };

const level = z.coerce
  .number()
  .int()
  .min(0, `Choose a level between 0 and ${MAX_ASCENSION}.`)
  .max(MAX_ASCENSION, `Choose a level between 0 and ${MAX_ASCENSION}.`);

export const ascensionLimitsSchema = z.object({ sevenStar: level, fourToSix: level });

/** Reads the stored value; anything missing or broken falls back to the defaults. */
export function parseAscensionLimits(stored: string | undefined): AscensionLimits {
  if (stored === undefined) return defaultAscensionLimits;
  try {
    const parsed = ascensionLimitsSchema.safeParse(JSON.parse(stored));
    return parsed.success ? parsed.data : defaultAscensionLimits;
  } catch {
    return defaultAscensionLimits;
  }
}
