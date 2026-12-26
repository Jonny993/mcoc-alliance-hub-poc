import "server-only";

import { champions, type ChampionClass } from "@mcoc/db/schema";
import { searchByName } from "@mcoc/ui/lib/champion-match";
import { asc, eq } from "drizzle-orm";

import { db } from "@/lib/db";

import type { CatalogFilters } from "./filters";

export interface CatalogChampion {
  slug: string;
  name: string;
  championClass: ChampionClass;
  maxRarity: number | null;
  sourceUrl: string;
  imageUrl: string | null;
}

export interface CatalogPage {
  champions: CatalogChampion[];
  /** Champions per class for the current search, and the total. */
  counts: Partial<Record<ChampionClass, number>>;
  total: number;
}

export interface ChampionDetail extends CatalogChampion {
  tags: string[];
  abilities: string[];
  /** Whether the champion can be ascended; null when the wiki does not say. */
  ascendable: boolean | null;
  /** How to use the champion, from the wiki: what the kit does, on attack, on defense. */
  usageMechanics: string | null;
  usageAttacker: string | null;
  usageDefender: string | null;
}

/** One champion with its tags and abilities, or null when the slug is unknown. */
export async function getChampionDetail(slug: string): Promise<ChampionDetail | null> {
  const [row] = await db()
    .select({
      slug: champions.slug,
      name: champions.name,
      championClass: champions.championClass,
      maxRarity: champions.maxRarity,
      sourceUrl: champions.sourceUrl,
      imageUrl: champions.imageUrl,
      tags: champions.tags,
      abilities: champions.abilities,
      ascendable: champions.ascendable,
      usageMechanics: champions.usageMechanics,
      usageAttacker: champions.usageAttacker,
      usageDefender: champions.usageDefender,
    })
    .from(champions)
    .where(eq(champions.slug, slug))
    .limit(1);
  return row ?? null;
}

/**
 * Champions matching the filters, with counts per class for the chips. The search is the one every
 * champion search uses (punctuation, spaces and accents ignored, best matches first); the whole
 * catalog is a few hundred rows, so it runs here and not in SQL.
 */
export async function getCatalog(filters: CatalogFilters): Promise<CatalogPage> {
  const all: CatalogChampion[] = await db()
    .select({
      slug: champions.slug,
      name: champions.name,
      championClass: champions.championClass,
      maxRarity: champions.maxRarity,
      sourceUrl: champions.sourceUrl,
      imageUrl: champions.imageUrl,
    })
    .from(champions)
    .orderBy(asc(champions.name));

  const found = filters.query ? searchByName(all, filters.query, (c) => c.name) : all;
  const counts: Partial<Record<ChampionClass, number>> = {};
  for (const champion of found) {
    counts[champion.championClass] = (counts[champion.championClass] ?? 0) + 1;
  }
  const shown = filters.championClass
    ? found.filter((champion) => champion.championClass === filters.championClass)
    : found;
  return { champions: shown, counts, total: found.length };
}
