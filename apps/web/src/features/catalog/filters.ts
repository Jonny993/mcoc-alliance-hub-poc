import { championClasses, type ChampionClass } from "@mcoc/db/schema";
import { z } from "zod";

import { compareClasses } from "@/lib/class-order";

export const catalogSorts = ["rarity", "name", "class"] as const;
export type CatalogSort = (typeof catalogSorts)[number];
export const catalogSortLabels: Record<CatalogSort, string> = {
  rarity: "Highest rarity",
  name: "Name",
  class: "Class",
};

const filtersSchema = z.object({
  class: z.enum(championClasses).optional().catch(undefined),
  champion: z
    .string()
    .regex(/^[a-z0-9-]{1,80}$/)
    .optional()
    .catch(undefined),
  sort: z.enum(catalogSorts).optional().catch(undefined),
  q: z
    .string()
    .trim()
    .max(60)
    .optional()
    .catch(undefined)
    .transform((value) => (value ? value : undefined)),
});

export interface CatalogFilters {
  championClass?: ChampionClass | undefined;
  query?: string | undefined;
  /** Order of the cards; "rarity" when not set. */
  sort?: CatalogSort | undefined;
}

export interface CatalogParams extends CatalogFilters {
  /** Slug of the champion open in the detail dialog. */
  champion?: string | undefined;
}

/** Reads the filters from the URL; anything invalid is ignored rather than failing the page. */
export function parseCatalogFilters(
  params: Record<string, string | string[] | undefined>,
): CatalogParams {
  const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
  const parsed = filtersSchema.parse({
    class: first(params.class),
    q: first(params.q),
    champion: first(params.champion),
    sort: first(params.sort),
  });
  return {
    championClass: parsed.class,
    query: parsed.q,
    champion: parsed.champion,
    sort: parsed.sort && parsed.sort !== "rarity" ? parsed.sort : undefined,
  };
}

/** Query string for a filter link, keeping the other filter. */
export function catalogQuery(filters: CatalogParams): Record<string, string> {
  const query: Record<string, string> = {};
  if (filters.championClass) query.class = filters.championClass;
  if (filters.query) query.q = filters.query;
  if (filters.champion) query.champion = filters.champion;
  if (filters.sort && filters.sort !== "rarity") query.sort = filters.sort;
  return query;
}

/** Highest rarity first (unknown last), then by name; the other orders put their key first. */
export function sortCatalog<
  T extends { name: string; championClass: ChampionClass; maxRarity: number | null },
>(champions: readonly T[], sort: CatalogSort = "rarity"): T[] {
  const rarity = (c: T) => c.maxRarity ?? 0;
  const first: Record<CatalogSort, (a: T, b: T) => number> = {
    rarity: (a, b) => rarity(b) - rarity(a),
    name: () => 0,
    class: (a, b) => compareClasses(a.championClass, b.championClass),
  };
  return [...champions].sort((a, b) => first[sort](a, b) || a.name.localeCompare(b.name));
}
