import { championClasses, type ChampionClass } from "@mcoc/db/schema";
import { z } from "zod";

import { needsVerification } from "./import-merge";
import type { RosterCardData } from "./types";

export const rosterSorts = ["best", "name", "class", "rank", "signature", "ascension"] as const;
export type RosterSort = (typeof rosterSorts)[number];

export const rosterSortLabels: Record<RosterSort, string> = {
  best: "Best first",
  name: "Name",
  class: "Class",
  rank: "Rank",
  signature: "Signature",
  ascension: "Ascension",
};

const optionalInt = (min: number, max: number) =>
  z.coerce.number().int().min(min).max(max).optional().catch(undefined);

const paramsSchema = z.object({
  member: z.coerce.number().int().positive().optional().catch(undefined),
  stars: optionalInt(1, 7),
  rank: optionalInt(1, 6),
  asc: optionalInt(0, 4),
  class: z.enum(championClasses).optional().catch(undefined),
  verify: z.literal("1").optional().catch(undefined),
  view: z.literal("player").optional().catch(undefined),
  sort: z.enum(rosterSorts).optional().catch(undefined),
});

export interface RosterFilters {
  stars?: number | undefined;
  rank?: number | undefined;
  /** 0 selects champions that are not ascended. */
  ascension?: number | undefined;
  championClass?: ChampionClass | undefined;
  /** Only entries with a rank or signature that an import guessed. */
  toVerify?: boolean | undefined;
}

export interface RosterParams extends RosterFilters {
  /** Member whose roster is shown. */
  member?: number | undefined;
  /** Show the page as a player sees it: no choice of member. */
  playerView?: boolean | undefined;
  /** Order of the cards; "best" when not set. */
  sort?: RosterSort | undefined;
}

/** Reads the URL; anything invalid is ignored rather than failing the page. */
export function parseRosterParams(
  params: Record<string, string | string[] | undefined>,
): RosterParams {
  const first = (value: string | string[] | undefined) => {
    const one = Array.isArray(value) ? value[0] : value;
    return one === "" ? undefined : one;
  };
  const parsed = paramsSchema.parse({
    member: first(params.member),
    stars: first(params.stars),
    rank: first(params.rank),
    asc: first(params.asc),
    class: first(params.class),
    verify: first(params.verify),
    view: first(params.view),
    sort: first(params.sort),
  });
  return {
    member: parsed.member,
    stars: parsed.stars,
    rank: parsed.rank,
    ascension: parsed.asc,
    championClass: parsed.class,
    toVerify: parsed.verify === "1" ? true : undefined,
    playerView: parsed.view === "player" ? true : undefined,
    sort: parsed.sort && parsed.sort !== "best" ? parsed.sort : undefined,
  };
}

/** Query string for a link, leaving out what is not set. */
export function rosterQuery(params: RosterParams): Record<string, string> {
  const query: Record<string, string> = {};
  if (params.member !== undefined) query.member = String(params.member);
  if (params.stars !== undefined) query.stars = String(params.stars);
  if (params.rank !== undefined) query.rank = String(params.rank);
  if (params.ascension !== undefined) query.asc = String(params.ascension);
  if (params.championClass) query.class = params.championClass;
  if (params.toVerify) query.verify = "1";
  if (params.playerView) query.view = "player";
  if (params.sort && params.sort !== "best") query.sort = params.sort;
  return query;
}

export function hasRosterFilters(filters: RosterFilters): boolean {
  return (
    filters.stars !== undefined ||
    filters.rank !== undefined ||
    filters.ascension !== undefined ||
    filters.championClass !== undefined ||
    filters.toVerify === true
  );
}

export function applyRosterFilters(
  entries: readonly RosterCardData[],
  filters: RosterFilters,
): RosterCardData[] {
  return entries.filter(
    (entry) =>
      (filters.stars === undefined || entry.stars === filters.stars) &&
      (filters.rank === undefined || entry.rank === filters.rank) &&
      (filters.ascension === undefined || entry.ascension === filters.ascension) &&
      (filters.championClass === undefined || entry.championClass === filters.championClass) &&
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
      (a, b) => championClasses.indexOf(a) - championClasses.indexOf(b),
    ),
  };
}

const byBest = (a: RosterCardData, b: RosterCardData) =>
  b.stars - a.stars ||
  b.rank - a.rank ||
  b.signature - a.signature ||
  b.ascension - a.ascension ||
  a.name.localeCompare(b.name);

/**
 * The default order is "best first": rarity, rank, signature and ascension, then name. (Prestige would be
 * better, but it is not known yet.) Other orders put their own key first and fall back to best first.
 */
export function sortRoster(
  entries: readonly RosterCardData[],
  sort: RosterSort = "best",
): RosterCardData[] {
  const first: Record<RosterSort, (a: RosterCardData, b: RosterCardData) => number> = {
    best: () => 0,
    name: (a, b) => a.name.localeCompare(b.name),
    class: (a, b) =>
      championClasses.indexOf(a.championClass) - championClasses.indexOf(b.championClass),
    rank: (a, b) => b.rank - a.rank,
    signature: (a, b) => b.signature - a.signature,
    ascension: (a, b) => b.ascension - a.ascension,
  };
  return [...entries].sort((a, b) => first[sort](a, b) || byBest(a, b));
}
