import "server-only";

import { champions, type ChampionClass } from "@mcoc/db/schema";
import { and, asc, count, eq, ilike, type SQL } from "drizzle-orm";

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

function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (char) => `\\${char}`);
}

/** Champions matching the filters, by name, with counts per class for the chips. */
export async function getCatalog(filters: CatalogFilters): Promise<CatalogPage> {
  const search: SQL | undefined = filters.query
    ? ilike(champions.name, `%${escapeLike(filters.query)}%`)
    : undefined;
  const where = and(
    search,
    filters.championClass ? eq(champions.championClass, filters.championClass) : undefined,
  );

  const [rows, perClass] = await Promise.all([
    db()
      .select({
        slug: champions.slug,
        name: champions.name,
        championClass: champions.championClass,
        maxRarity: champions.maxRarity,
        sourceUrl: champions.sourceUrl,
        imageUrl: champions.imageUrl,
      })
      .from(champions)
      .where(where)
      .orderBy(asc(champions.name)),
    db()
      .select({ championClass: champions.championClass, total: count() })
      .from(champions)
      .where(search)
      .groupBy(champions.championClass),
  ]);

  const counts = Object.fromEntries(perClass.map((row) => [row.championClass, row.total]));
  const total = perClass.reduce((sum, row) => sum + row.total, 0);
  return { champions: rows, counts, total };
}
