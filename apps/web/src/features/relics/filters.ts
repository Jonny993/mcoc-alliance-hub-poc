import { championClasses, type ChampionClass } from "@mcoc/db/schema";
import { searchByName } from "@mcoc/ui/lib/champion-match";
import { z } from "zod";

import { classDisplayOrder } from "@/lib/class-order";
import {
  parseSortParam,
  sortByCriteria,
  sortToString,
  type SortCriterion,
  type SortDirection,
} from "@/lib/multi-sort";

export interface RelicBoost {
  name: string;
  icon: string | null;
}

/** A relic as the list needs it; the texts come with the details. */
export interface RelicSummary {
  /** Identifier in the source, used in links. */
  sourceId: number;
  name: string;
  image: string | null;
  relicType: string;
  /** Null when it is open to every class. */
  championClass: ChampionClass | null;
  /** The two stats of a Statcast (main, second), or the abilities of a Battlecast. */
  abilities: RelicBoost[];
  /** What it gives at its highest rarity, for the card: see `relicBoosts`. */
  boosts: RelicBoost[];
  rarities: number[];
  releaseDate: string | null;
  /** Prestige at the highest rarity and rank it has; null when the source does not know it. */
  topPrestige: number | null;
  /** How many champions it is recommended for. */
  champions: number;
}

export const isStatcast = (relic: { relicType: string }) =>
  relic.relicType.toLowerCase() === "statcast";

/**
 * The boosts of a relic at its highest rarity. A Statcast has its two stats. A Battlecast has three
 * places, one ability and two attributes, to fill from a longer list: the ones most often
 * recommended to champions are shown, in the source's order when they are even.
 */
export function relicBoosts(
  relic: { relicType: string; abilities: RelicBoost[]; attributes: RelicBoost[] },
  timesPicked: (name: string) => number,
): RelicBoost[] {
  if (isStatcast(relic)) return relic.abilities;
  const top = (list: RelicBoost[], places: number) =>
    [...list].sort((a, b) => timesPicked(b.name) - timesPicked(a.name)).slice(0, places);
  return [...top(relic.abilities, 1), ...top(relic.attributes, 2)];
}

export const relicSorts = ["prestige", "type", "picked", "released", "name"] as const;
export type RelicSort = (typeof relicSorts)[number];
export type RelicSortCriterion = SortCriterion<RelicSort>;
export const relicSortLabels: Record<RelicSort, string> = {
  prestige: "Prestige",
  type: "Type",
  picked: "Most picked",
  released: "Newest",
  name: "Name",
};

/** Highest, most picked and newest first; types and names A to Z. */
export function relicNaturalDirection(key: RelicSort): SortDirection {
  return key === "name" || key === "type" ? "asc" : "desc";
}

export const defaultRelicSort: readonly RelicSortCriterion[] = [
  { key: "prestige", direction: "desc" },
];

/** The relics open to every class have their own chip. */
export const relicClasses = [...championClasses, "all"] as const;
export type RelicClass = (typeof relicClasses)[number];
export const classKey = (relic: RelicSummary): RelicClass => relic.championClass ?? "all";

export interface RelicFilters {
  relicClass?: RelicClass | undefined;
  type?: string | undefined;
  rarity?: number | undefined;
  /** Main and second stat of a Statcast, by name. */
  main?: string | undefined;
  second?: string | undefined;
  query?: string | undefined;
  sort?: readonly RelicSortCriterion[] | undefined;
}

export interface RelicParams extends RelicFilters {
  /** The relic open in the details, by source id. */
  relic?: number | undefined;
  show?: number | undefined;
}

export const relicPageSize = 40;

const text = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .catch(undefined)
    .transform((value) => (value ? value : undefined));
const whole = (max: number) => z.coerce.number().int().min(1).max(max).optional().catch(undefined);

const paramsSchema = z.object({
  class: z.enum(relicClasses).optional().catch(undefined),
  type: text(20),
  rarity: whole(9),
  main: text(40),
  second: text(40),
  q: text(60),
  relic: whole(1_000_000),
  show: whole(10_000),
  sort: z.string().max(80).optional().catch(undefined),
});

/** Reads the filters from the URL; anything invalid is ignored rather than failing the page. */
export function parseRelicParams(
  params: Record<string, string | string[] | undefined>,
): RelicParams {
  const parsed = paramsSchema.parse(
    Object.fromEntries(
      Object.entries(params).map(([key, value]) => [key, Array.isArray(value) ? value[0] : value]),
    ),
  );
  return {
    relicClass: parsed.class,
    type: parsed.type,
    rarity: parsed.rarity,
    main: parsed.main,
    second: parsed.second,
    query: parsed.q,
    relic: parsed.relic,
    show: Math.max(parsed.show ?? relicPageSize, relicPageSize),
    sort:
      parsed.sort === undefined
        ? [...defaultRelicSort]
        : parseSortParam(parsed.sort, relicSorts, relicNaturalDirection),
  };
}

/** Query of a link, without the values that are the default. */
export function relicQuery(params: RelicParams): Record<string, string> {
  const query: Record<string, string> = {};
  if (params.relicClass) query.class = params.relicClass;
  if (params.type) query.type = params.type;
  if (params.rarity) query.rarity = String(params.rarity);
  if (params.main) query.main = params.main;
  if (params.second) query.second = params.second;
  if (params.query) query.q = params.query;
  if (params.relic) query.relic = String(params.relic);
  if (params.show && params.show > relicPageSize) query.show = String(params.show);
  if (params.sort && sortToString(params.sort) !== sortToString(defaultRelicSort))
    query.sort = sortToString(params.sort);
  return query;
}

type FilterKey = "relicClass" | "type" | "rarity" | "main" | "second";

const tests: Record<FilterKey, (relic: RelicSummary, filters: RelicFilters) => boolean> = {
  relicClass: (relic, { relicClass }) => !relicClass || classKey(relic) === relicClass,
  type: (relic, { type }) => !type || relic.relicType === type,
  rarity: (relic, { rarity }) => !rarity || relic.rarities.includes(rarity),
  main: (relic, { main }) => !main || (isStatcast(relic) && relic.abilities[0]?.name === main),
  second: (relic, { second }) =>
    !second || (isStatcast(relic) && relic.abilities[1]?.name === second),
};
const filterKeys = Object.keys(tests) as FilterKey[];

export interface Facet<T> {
  value: T;
  /** Relics left if this value is picked, with the other filters as they are. */
  count: number;
}

export interface RelicFacets {
  total: Record<"relicClass" | "type" | "rarity", number>;
  relicClass: Facet<RelicClass>[];
  type: Facet<string>[];
  rarity: Facet<number>[];
  main: Facet<string>[];
  second: Facet<string>[];
}

/**
 * The relics that match, in order, and what each filter could still pick. The values come from the
 * whole list, so a chip never disappears under the finger; the counts follow the other filters.
 */
export function filterRelics(
  all: readonly RelicSummary[],
  filters: RelicFilters,
): { relics: RelicSummary[]; facets: RelicFacets } {
  const found = filters.query
    ? searchByName(all, filters.query, (relic) =>
        [relic.name, ...[...relic.abilities, ...relic.boosts].map(({ name }) => name)].join(" "),
      )
    : [...all];
  const without = (skipped: FilterKey) =>
    found.filter((relic) =>
      filterKeys.every((key) => key === skipped || tests[key](relic, filters)),
    );

  function facet<T>(
    key: FilterKey,
    valuesOf: (relic: RelicSummary) => readonly T[],
    compare: (a: T, b: T) => number,
  ): { total: number; list: Facet<T>[] } {
    const left = without(key);
    const values = [...new Set(all.flatMap(valuesOf))].sort(compare);
    return {
      total: left.length,
      list: values.map((value) => ({
        value,
        count: left.filter((relic) => valuesOf(relic).includes(value)).length,
      })),
    };
  }

  const classOrder = [...classDisplayOrder, "all"] as const;
  const byName = (a: string, b: string) => a.localeCompare(b);
  const stat = (index: number) => (relic: RelicSummary) => {
    const name = isStatcast(relic) ? relic.abilities[index]?.name : undefined;
    return name ? [name] : [];
  };
  const relicClass = facet(
    "relicClass",
    (relic) => [classKey(relic)],
    (a, b) => classOrder.indexOf(a) - classOrder.indexOf(b),
  );
  const type = facet(
    "type",
    (relic) => [relic.relicType],
    (a, b) => byName(b, a),
  );
  const rarity = facet(
    "rarity",
    (relic) => relic.rarities,
    (a, b) => b - a,
  );

  return {
    relics: sortRelics(
      found.filter((relic) => filterKeys.every((key) => tests[key](relic, filters))),
      filters.sort,
    ),
    facets: {
      total: { relicClass: relicClass.total, type: type.total, rarity: rarity.total },
      relicClass: relicClass.list,
      type: type.list,
      rarity: rarity.list,
      main: facet("main", stat(0), byName).list,
      second: facet("second", stat(1), byName).list,
    },
  };
}

/** Sorts by the criteria in order; ties go by prestige, then the most
 * recommended, then class in the game's order, then name. */
export function sortRelics(
  relics: readonly RelicSummary[],
  sort: readonly RelicSortCriterion[] = defaultRelicSort,
): RelicSummary[] {
  const classRank = (relic: RelicSummary) =>
    relic.championClass ? classDisplayOrder.indexOf(relic.championClass) : classDisplayOrder.length;
  return sortByCriteria(
    relics,
    [...sort, ...defaultRelicSort],
    {
      type: (a, b) => a.relicType.localeCompare(b.relicType),
      prestige: (a, b) => (a.topPrestige ?? -1) - (b.topPrestige ?? -1),
      picked: (a, b) => a.champions - b.champions,
      released: (a, b) => (a.releaseDate ?? "").localeCompare(b.releaseDate ?? ""),
      name: (a, b) => a.name.localeCompare(b.name),
    },
    (a, b) =>
      b.champions - a.champions || classRank(a) - classRank(b) || a.name.localeCompare(b.name),
  );
}

/** How many filters are set, for the button that hides them on a phone. The search is not one. */
export function activeFilterCount(filters: RelicFilters): number {
  return [filters.type, filters.rarity, filters.main, filters.second].filter(Boolean).length;
}
