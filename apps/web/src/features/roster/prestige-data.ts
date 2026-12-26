import "server-only";

import {
  calculatePrestige,
  rarityFromStars,
  type PrestigeChampion,
  type PrestigeShared,
} from "@mcoc/game-data/prestige";
import { championPrestige, prestigeShared } from "@mcoc/db/schema";
import type { DetailsPrestigeEntry } from "@mcoc/ui/champion-details";
import { eq, inArray } from "drizzle-orm";

import type { AscensionLimits } from "@/features/game/limits";
import { db } from "@/lib/db";

import { maxAscensionFor, maxRankFor, maxSignatureFor } from "./schema";

interface Query {
  championId: number;
  stars: number;
  rank: number;
  signature: number;
  ascension: number;
}

/**
 * The prestige of each query, in the same order; null where the champion has no data or the
 * rarity and rank are not in it. An empty or missing table gives only nulls: prestige is an extra,
 * never a reason for the page to fail.
 */
export async function prestigeFor(queries: readonly Query[]): Promise<(number | null)[]> {
  if (queries.length === 0) return [];
  try {
    const ids = [...new Set(queries.map((query) => query.championId))];
    const [sharedRow] = await db()
      .select()
      .from(prestigeShared)
      .where(eq(prestigeShared.key, "shared"));
    if (!sharedRow) return queries.map(() => null);
    const rows = await db()
      .select({ championId: championPrestige.championId, data: championPrestige.data })
      .from(championPrestige)
      .where(inArray(championPrestige.championId, ids));
    const shared = sharedRow.data as PrestigeShared;
    const byChampion = new Map(rows.map((row) => [row.championId, row.data as PrestigeChampion]));
    return queries.map((query) => {
      const data = byChampion.get(query.championId);
      const rarity = rarityFromStars(query.stars);
      if (!data || !rarity) return null;
      return calculatePrestige(shared, data, {
        rarity,
        rank: query.rank,
        signature: query.signature,
        ascension: query.ascension,
      });
    });
  } catch (error) {
    // A warning, not an error: the dev overlay turns console.error into a popup, and a database
    // without the prestige tables yet is a normal state.
    console.warn(
      "Prestige unavailable (tables missing or empty?):",
      error instanceof Error ? error.message : String(error),
    );
    return queries.map(() => null);
  }
}

/** Rarities the details page lists: below 5★ prestige hardly matters. */
const DETAIL_STARS = [7, 6, 5] as const;

/**
 * Every prestige value of one champion for the details page: per rarity, rank and ascension a list
 * with one number per signature level (the page picks, nothing is calculated in the browser).
 * Empty when the champion has no data or the tables are missing.
 */
export async function prestigeTableFor(
  championId: number,
  limits: AscensionLimits,
  ascendable: boolean | null,
): Promise<DetailsPrestigeEntry[]> {
  try {
    const [sharedRow] = await db()
      .select()
      .from(prestigeShared)
      .where(eq(prestigeShared.key, "shared"));
    const [row] = await db()
      .select({ data: championPrestige.data })
      .from(championPrestige)
      .where(eq(championPrestige.championId, championId));
    if (!sharedRow || !row) return [];
    const shared = sharedRow.data as PrestigeShared;
    const data = row.data as PrestigeChampion;
    const entries: DetailsPrestigeEntry[] = [];
    for (const stars of DETAIL_STARS) {
      const rarity = rarityFromStars(stars);
      const ranks = rarity ? data.ranks[rarity] : undefined;
      if (!rarity || !ranks) continue;
      const tiers = Math.max(0, ...(data.ascensions[rarity] ?? []).map((tier) => tier.tier));
      const maxAscension =
        ascendable === false ? 0 : Math.min(tiers, maxAscensionFor(stars, limits));
      for (const rank of Object.keys(ranks).map(Number)) {
        if (rank > maxRankFor(stars)) continue;
        for (let ascension = 0; ascension <= maxAscension; ascension++) {
          const values: number[] = [];
          for (let signature = 0; signature <= maxSignatureFor(stars); signature++) {
            const value = calculatePrestige(shared, data, { rarity, rank, signature, ascension });
            if (value === null) break;
            values.push(value);
          }
          if (values.length > 0) entries.push({ stars, rank, ascension, values });
        }
      }
    }
    return entries;
  } catch (error) {
    console.warn(
      "Prestige unavailable (tables missing or empty?):",
      error instanceof Error ? error.message : String(error),
    );
    return [];
  }
}
