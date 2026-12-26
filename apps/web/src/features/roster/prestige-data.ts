import "server-only";

import {
  calculatePrestige,
  rarityFromStars,
  type PrestigeChampion,
  type PrestigeShared,
} from "@mcoc/game-data/prestige";
import { championPrestige, prestigeShared } from "@mcoc/db/schema";
import { eq, inArray } from "drizzle-orm";

import { db } from "@/lib/db";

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
