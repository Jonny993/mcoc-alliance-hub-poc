/**
 * Prestige inputs, in the compact shape stored in the database.
 *
 * Prestige ("hero rating") is computed from, per rarity and rank, the champion's maximum health and
 * attack, a list of rating modifiers, a signature curve and the ascension tiers. See `calculate.ts`.
 */

/** The game's rarity keys in star order: 2★ to 7★. 1★ champions have no prestige data. */
export const PRESTIGE_RARITIES = ["un", "rar", "ep", "leg", "t6", "t7"] as const;
export type PrestigeRarity = (typeof PRESTIGE_RARITIES)[number];

/** Maps the star count (2-7) to the rarity key; undefined for anything else. */
export function rarityFromStars(stars: number): PrestigeRarity | undefined {
  return PRESTIGE_RARITIES[stars - 2];
}

/** Data shared by every champion: rating modifiers, signature curves, per-rarity properties. */
export interface PrestigeShared {
  statModifiers: Record<string, StatModifier>;
  curves: Record<string, SignatureCurve>;
  rarities: Record<string, RarityProperties>;
}

export interface StatModifier {
  hp: number;
  attack: number;
  /** Growth constant of the logarithmic signature scaling. */
  growth?: number;
  /** Name of a `curves` entry; when set it replaces the logarithmic scaling. */
  curve?: string;
}

/** `a * signature^exp + b * signature + c`. */
export interface SignatureCurve {
  a: number;
  b: number;
  c: number;
  exp: number;
}

export interface RarityProperties {
  maxSignature: number;
  /** Modifier groups applied to every champion of this rarity. */
  globalGroups: string[];
}

export interface RankData {
  maxHp: number;
  attack: number;
  /** Rank-level multipliers, applied after the modifiers; null when the source has none. */
  ratingHp: number | null;
  ratingAttack: number | null;
  /** Modifiers listed directly on the rank. When empty the groups in `groups` are used. */
  mods: string[];
  groups: string[];
  sigMods: string[];
  sigGroups: string[];
}

export interface AscensionTier {
  tier: number;
  attack: number;
  health: number;
  /** Whether the tier adds to prestige. */
  affectsPrestige: boolean;
}

/** One champion's prestige data. */
export interface PrestigeChampion {
  /** Weights of health and attack in the rating (the game uses 0.074 and 1). */
  weights: { hp: number; attack: number };
  /** Modifier groups of this champion: group id to modifier ids. */
  groups: Record<string, string[]>;
  ranks: Partial<Record<PrestigeRarity, Record<number, RankData>>>;
  ascensions: Partial<Record<PrestigeRarity, AscensionTier[]>>;
}

export interface PrestigeQuery {
  rarity: PrestigeRarity;
  rank: number;
  /** Signature level, 0 up to the rarity's maximum. */
  signature: number;
  /** Ascension tier, 0 for none. */
  ascension: number;
}
