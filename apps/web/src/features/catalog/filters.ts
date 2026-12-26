import { championClasses, type ChampionClass } from "@mcoc/db/schema";
import { z } from "zod";

import {
  cycleSort,
  parseSortParam,
  sortByCriteria,
  sortToString,
  type SortCriterion,
  type SortDirection,
} from "@/lib/multi-sort";

export const catalogSorts = ["prestige", "rarity", "name"] as const;
export type CatalogSort = (typeof catalogSorts)[number];
export type CatalogSortCriterion = SortCriterion<CatalogSort>;
export const catalogSortLabels: Record<CatalogSort, string> = {
  prestige: "Prestige",
  rarity: "Highest rarity",
  name: "Name",
};

/** Best first for prestige and rarity, A to Z for names: the same rule as the roster. */
export function catalogNaturalDirection(key: CatalogSort): SortDirection {
  return key === "name" ? "asc" : "desc";
}

/** The default order: the highest prestige a champion can reach, then by name. */
export const defaultCatalogSort: readonly CatalogSortCriterion[] = [
  { key: "prestige", direction: "desc" },
];

export const cycleCatalogSort = (sort: readonly CatalogSortCriterion[], key: CatalogSort) =>
  cycleSort(sort, key, catalogNaturalDirection);

const filtersSchema = z.object({
  class: z.enum(championClasses).optional().catch(undefined),
  champion: z
    .string()
    .regex(/^[a-z0-9-]{1,80}$/)
    .optional()
    .catch(undefined),
  sort: z.string().max(80).optional().catch(undefined),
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
  /** Order of the cards, criterion by criterion; highest rarity first when not set. */
  sort?: readonly CatalogSortCriterion[] | undefined;
}

export interface CatalogParams extends CatalogFilters {
  /** Slug of the champion open in the detail dialog. */
  champion?: string | undefined;
  /** How many champions the list shows (a page at a time keeps phones fast). */
  show?: number | undefined;
}

/** Champions shown per page of the catalog list. */
export const catalogPageSize = 60;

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
    sort:
      parsed.sort === undefined
        ? [...defaultCatalogSort]
        : parseSortParam(parsed.sort, catalogSorts, catalogNaturalDirection),
  };
}

/** Query string for a filter link, keeping the other filter. */
export function catalogQuery(filters: CatalogParams): Record<string, string> {
  const query: Record<string, string> = {};
  if (filters.championClass) query.class = filters.championClass;
  if (filters.query) query.q = filters.query;
  if (filters.champion) query.champion = filters.champion;
  if (filters.show && filters.show > catalogPageSize) query.show = String(filters.show);
  if (filters.sort && sortToString(filters.sort) !== sortToString(defaultCatalogSort))
    query.sort = sortToString(filters.sort);
  return query;
}

/** Sorts by the criteria in order; ties fall back to highest prestige first, then the name. */
export function sortCatalog<
  T extends {
    name: string;
    championClass: ChampionClass;
    maxRarity: number | null;
    maxPrestige?: number | null | undefined;
  },
>(champions: readonly T[], sort: readonly CatalogSortCriterion[] = defaultCatalogSort): T[] {
  const compareBy: Record<CatalogSort, (a: T, b: T) => number> = {
    prestige: (a, b) => (a.maxPrestige ?? -1) - (b.maxPrestige ?? -1),
    name: (a, b) => a.name.localeCompare(b.name),
    rarity: (a, b) => (a.maxRarity ?? 0) - (b.maxRarity ?? 0),
  };
  return sortByCriteria(champions, [...sort, ...defaultCatalogSort], compareBy, (a, b) =>
    a.name.localeCompare(b.name),
  );
}
