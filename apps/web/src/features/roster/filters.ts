import { championClasses, MAX_ASCENSION, type ChampionClass } from "@mcoc/db/schema";
import { z } from "zod";

import { compareClasses } from "@/lib/class-order";
import {
  cycleSort as cycleCriteria,
  parseSortParam,
  sortByCriteria,
  sortToString,
  type SortCriterion as GenericSortCriterion,
  type SortDirection,
} from "@/lib/multi-sort";

import { needsVerification } from "./import-merge";
import type { RosterCardData } from "./types";

export const rosterSortKeys = ["stars", "rank", "signature", "ascension", "name", "class"] as const;
export type RosterSortKey = (typeof rosterSortKeys)[number];
export type { SortDirection };
export type SortCriterion = GenericSortCriterion<RosterSortKey>;

export const rosterSortLabels: Record<RosterSortKey, string> = {
  stars: "Rarity",
  rank: "Rank",
  signature: "Signature",
  ascension: "Ascension",
  name: "Name",
  class: "Class",
};

/** The direction a criterion starts with: best first for the numbers, A to Z for names and classes. */
export function naturalDirection(key: RosterSortKey): SortDirection {
  return key === "name" || key === "class" ? "asc" : "desc";
}

/** The default order: rarity, rank, signature and ascension, best first. */
export const defaultRosterSort: readonly SortCriterion[] = [
  { key: "stars", direction: "desc" },
  { key: "rank", direction: "desc" },
  { key: "signature", direction: "desc" },
  { key: "ascension", direction: "desc" },
];

export interface RosterFilters {
  /** Empty lists mean "no filter on this". Several values of one filter are alternatives (7★ or 6★). */
  stars: number[];
  rank: number[];
  /** 0 selects champions that are not ascended. */
  ascension: number[];
  championClasses: ChampionClass[];
  /** Only entries with a rank or signature that an import guessed. */
  toVerify: boolean;
}

/** What the roster shows on entering: 7★ champions at R4 or R5, every class. */
export const defaultRosterFilters: RosterFilters = {
  stars: [7],
  rank: [5, 4],
  ascension: [],
  championClasses: [],
  toVerify: false,
};

export const noRosterFilters: RosterFilters = {
  stars: [],
  rank: [],
  ascension: [],
  championClasses: [],
  toVerify: false,
};

/**
 * The defaults for one roster: the highest rarity the roster has, and the highest rank among the
 * champions of that rarity, so a value the roster does not have is never active without a chip.
 */
export function defaultRosterFiltersFor(
  entries: readonly Pick<RosterCardData, "stars" | "rank">[],
): RosterFilters {
  if (entries.length === 0) return { ...defaultRosterFilters, stars: [], rank: [] };
  const stars = Math.max(...entries.map((entry) => entry.stars));
  const rank = Math.max(
    ...entries.filter((entry) => entry.stars === stars).map((entry) => entry.rank),
  );
  return { ...defaultRosterFilters, stars: [stars], rank: [rank] };
}

/** True when the filters leave out some champions. */
export function hasActiveFilters(filters: RosterFilters): boolean {
  return (
    filters.stars.length +
      filters.rank.length +
      filters.ascension.length +
      filters.championClasses.length >
      0 || filters.toVerify
  );
}

export interface RosterParams {
  /** Member whose roster is shown. */
  member?: number | undefined;
  /** Show the page as a player sees it: no choice of member. */
  playerView?: boolean | undefined;
  filters: RosterFilters;
  /** Criteria in order of priority: the first one decides, the next ones break ties. */
  sort: SortCriterion[];
}

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

/** "7,6" -> [7, 6]; invalid or out-of-range items are dropped. A missing parameter gives the default. */
function parseNumbers(
  value: string | undefined,
  min: number,
  max: number,
  fallback: number[],
): number[] {
  if (value === undefined) return fallback;
  const numbers = value
    .split(",")
    .filter((item) => item.trim() !== "")
    .map(Number)
    .filter((n) => Number.isInteger(n) && n >= min && n <= max);
  return [...new Set(numbers)].sort((a, b) => b - a);
}

function parseClasses(value: string | undefined, fallback: ChampionClass[]): ChampionClass[] {
  if (value === undefined) return fallback;
  const wanted = new Set(value.split(","));
  return championClasses.filter((c) => wanted.has(c)).sort(compareClasses);
}

function parseSort(value: string | undefined): SortCriterion[] {
  if (value === undefined) return [...defaultRosterSort];
  return parseSortParam(value, rosterSortKeys, naturalDirection);
}

/**
 * Reads the URL; anything invalid is ignored rather than failing the page. A filter that is absent
 * from the URL has its default value; one that is present but empty ("stars=") is switched off.
 */
export function parseRosterParams(
  params: Record<string, string | string[] | undefined>,
  defaults: RosterFilters = defaultRosterFilters,
): RosterParams {
  const member = z.coerce
    .number()
    .int()
    .positive()
    .safeParse(first(params.member) || undefined);
  return {
    member: member.success ? member.data : undefined,
    playerView: first(params.view) === "player" ? true : undefined,
    filters: {
      stars: parseNumbers(first(params.stars), 1, 7, defaults.stars),
      rank: parseNumbers(first(params.rank), 1, 6, defaults.rank),
      ascension: parseNumbers(first(params.asc), 0, MAX_ASCENSION, defaults.ascension),
      championClasses: parseClasses(first(params.class), defaults.championClasses),
      toVerify: first(params.verify) === "1",
    },
    sort: parseSort(first(params.sort)),
  };
}

const sameList = (a: readonly unknown[], b: readonly unknown[]) =>
  a.length === b.length && a.every((value, i) => value === b[i]);

export interface RosterQueryInput {
  member?: number | undefined;
  playerView?: boolean | undefined;
  filters?: RosterFilters | undefined;
  /** The defaults in force for this roster (see defaultRosterFiltersFor). */
  defaults?: RosterFilters | undefined;
  sort?: readonly SortCriterion[] | undefined;
}

/** Query string for a link: only what differs from the defaults (an emptied filter is written empty). */
export function rosterQuery(params: RosterQueryInput): Record<string, string> {
  const query: Record<string, string> = {};
  if (params.member !== undefined) query.member = String(params.member);
  if (params.playerView) query.view = "player";
  const filters = params.filters ?? defaultRosterFilters;
  const defaults = params.defaults ?? defaultRosterFilters;
  if (!sameList(filters.stars, defaults.stars)) query.stars = filters.stars.join(",");
  if (!sameList(filters.rank, defaults.rank)) query.rank = filters.rank.join(",");
  if (!sameList(filters.ascension, defaults.ascension)) query.asc = filters.ascension.join(",");
  if (!sameList(filters.championClasses, defaults.championClasses))
    query.class = filters.championClasses.join(",");
  if (filters.toVerify) query.verify = "1";
  if (params.sort && sortToString(params.sort) !== sortToString(defaultRosterSort))
    query.sort = sortToString(params.sort);
  return query;
}

/** True when the filters differ from the defaults. */
export function hasChangedFilters(
  filters: RosterFilters,
  defaults: RosterFilters = defaultRosterFilters,
): boolean {
  return (
    !sameList(filters.stars, defaults.stars) ||
    !sameList(filters.rank, defaults.rank) ||
    !sameList(filters.ascension, defaults.ascension) ||
    !sameList(filters.championClasses, defaults.championClasses) ||
    filters.toVerify
  );
}

/** Adds the value to a list, or removes it when it is already there. */
export function toggleValue<T>(list: readonly T[], value: T, order: (a: T, b: T) => number): T[] {
  return list.includes(value)
    ? list.filter((item) => item !== value)
    : [...list, value].sort(order);
}

/**
 * Click on a sort chip: a criterion that is not used yet becomes the first one; clicking it again flips
 * its direction, and a third click takes it out.
 */
export function cycleSort(sort: readonly SortCriterion[], key: RosterSortKey): SortCriterion[] {
  return cycleCriteria(sort, key, naturalDirection);
}

export function applyRosterFilters(
  entries: readonly RosterCardData[],
  filters: RosterFilters,
): RosterCardData[] {
  const ok = <T>(list: readonly T[], value: T) => list.length === 0 || list.includes(value);
  return entries.filter(
    (entry) =>
      ok(filters.stars, entry.stars) &&
      ok(filters.rank, entry.rank) &&
      ok(filters.ascension, entry.ascension) &&
      ok(filters.championClasses, entry.championClass) &&
      (!filters.toVerify || needsVerification(entry)),
  );
}

export interface FacetValue<T> {
  value: T;
  count: number;
}

export interface RosterFacets {
  stars: FacetValue<number>[];
  rank: FacetValue<number>[];
  ascension: FacetValue<number>[];
  championClass: FacetValue<ChampionClass>[];
}

function tally<T>(values: readonly T[], compare: (a: T, b: T) => number): FacetValue<T>[] {
  const counts = new Map<T, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  return [...counts.entries()]
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => compare(a.value, b.value));
}

/**
 * A filter row is shown while it has at least one chip, even when its only value is switched off:
 * otherwise a single value (only 7★ champions) could not be selected again once removed.
 */
export function showFilterRow(chips: readonly unknown[]): boolean {
  return chips.length > 0;
}

/** The values present in a roster, with how many champions have each, for the filter chips. */
export function rosterFacets(entries: readonly RosterCardData[]): RosterFacets {
  const descending = (a: number, b: number) => b - a;
  return {
    stars: tally(
      entries.map((entry) => entry.stars),
      descending,
    ),
    rank: tally(
      entries.map((entry) => entry.rank),
      descending,
    ),
    ascension: tally(
      entries.map((entry) => entry.ascension),
      descending,
    ),
    championClass: tally(
      entries.map((entry) => entry.championClass),
      compareClasses,
    ),
  };
}

const compareBy: Record<RosterSortKey, (a: RosterCardData, b: RosterCardData) => number> = {
  stars: (a, b) => a.stars - b.stars,
  rank: (a, b) => a.rank - b.rank,
  signature: (a, b) => a.signature - b.signature,
  ascension: (a, b) => a.ascension - b.ascension,
  name: (a, b) => a.name.localeCompare(b.name),
  class: (a, b) => compareClasses(a.championClass, b.championClass),
};

/**
 * Sorts by the criteria in order. Whatever they leave tied falls back to the default order (rarity, rank,
 * signature, ascension, best first), then to the name. (Prestige would be better, but it is not known yet.)
 */
export function sortRoster(
  entries: readonly RosterCardData[],
  sort: readonly SortCriterion[] = defaultRosterSort,
): RosterCardData[] {
  return sortByCriteria(entries, [...sort, ...defaultRosterSort], compareBy, (a, b) =>
    a.name.localeCompare(b.name),
  );
}
