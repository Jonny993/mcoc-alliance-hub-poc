import { describe, expect, it } from "vitest";

import {
  applyRosterFilters,
  cycleSort,
  defaultRosterFilters,
  defaultRosterFiltersFor,
  defaultRosterSort,
  hasActiveFilters,
  hasChangedFilters,
  noRosterFilters,
  parseRosterParams,
  rosterFacets,
  rosterQuery,
  showFilterRow,
  sortRoster,
  toggleValue,
  type RosterFilters,
} from "./filters";
import type { RosterCardData } from "./types";

function entry(overrides: Partial<RosterCardData> & { id: number }): RosterCardData {
  return {
    championId: overrides.id,
    name: `Champion ${overrides.id}`,
    championClass: "mutant",
    portraitUrl: "/assets/x.webp",
    imageUrl: null,
    maxRarity: 7,
    stars: 7,
    rank: 3,
    signature: 0,
    ascension: 0,
    rankEstimated: false,
    signatureEstimated: false,
    ...overrides,
  };
}

const roster = [
  entry({ id: 1, stars: 7, rank: 5, ascension: 1, championClass: "cosmic", signature: 200 }),
  entry({ id: 2, stars: 7, rank: 4, championClass: "tech" }),
  entry({ id: 3, stars: 6, rank: 5, championClass: "tech", signature: 20 }),
  entry({ id: 4, stars: 6, rank: 5, championClass: "tech", signature: 140, name: "Aaa" }),
];

describe("parseRosterParams", () => {
  it("uses the defaults when the URL has no filters", () => {
    const params = parseRosterParams({});
    expect(params.filters).toEqual(defaultRosterFilters);
    expect(params.filters).toEqual({
      stars: [7],
      rank: [5, 4],
      ascension: [],
      championClasses: [],
      toVerify: false,
    });
    expect(params.sort).toEqual(defaultRosterSort);
  });

  it("reads lists, member and player view", () => {
    const params = parseRosterParams({
      member: "12",
      stars: "6,7",
      rank: "5",
      asc: "0",
      class: "tech,cosmic",
      view: "player",
    });
    expect(params.member).toBe(12);
    expect(params.playerView).toBe(true);
    expect(params.filters).toEqual({
      stars: [7, 6],
      rank: [5],
      ascension: [0],
      championClasses: ["cosmic", "tech"],
      toVerify: false,
    });
  });

  it("treats an empty parameter as switched off, not as the default", () => {
    expect(parseRosterParams({ stars: "", rank: "", class: "" }).filters).toEqual(noRosterFilters);
  });

  it("drops invalid and out-of-range items", () => {
    const params = parseRosterParams({ member: "abc", stars: "9,x,6", asc: "-1", class: "nope" });
    expect(params.member).toBeUndefined();
    expect(params.filters.stars).toEqual([6]);
    expect(params.filters.ascension).toEqual([]);
    expect(params.filters.championClasses).toEqual([]);
  });

  it("reads the sort criteria with their direction", () => {
    expect(parseRosterParams({ sort: "name,rank:asc,rank:desc,bogus" }).sort).toEqual([
      { key: "name", direction: "asc" },
      { key: "rank", direction: "asc" },
    ]);
    expect(parseRosterParams({ sort: "" }).sort).toEqual([]);
  });
});

describe("entries to verify", () => {
  const mixed = [
    entry({ id: 1 }),
    entry({ id: 2, rankEstimated: true }),
    entry({ id: 3, signatureEstimated: true }),
  ];

  it("reads and writes the filter in the URL", () => {
    expect(parseRosterParams({ verify: "1" }).filters.toVerify).toBe(true);
    expect(parseRosterParams({ verify: "yes" }).filters.toVerify).toBe(false);
    expect(rosterQuery({ filters: { ...defaultRosterFilters, toVerify: true } })).toEqual({
      verify: "1",
    });
    expect(hasChangedFilters({ ...defaultRosterFilters, toVerify: true })).toBe(true);
    expect(hasActiveFilters({ ...noRosterFilters, toVerify: true })).toBe(true);
  });

  it("keeps only the entries with a guessed rank or signature", () => {
    expect(
      applyRosterFilters(mixed, { ...noRosterFilters, toVerify: true }).map((e) => e.id),
    ).toEqual([2, 3]);
    expect(applyRosterFilters(mixed, noRosterFilters).map((e) => e.id)).toEqual([1, 2, 3]);
  });
});

describe("rosterQuery", () => {
  it("leaves out whatever is the default", () => {
    expect(rosterQuery({})).toEqual({});
    expect(rosterQuery({ filters: defaultRosterFilters, sort: defaultRosterSort })).toEqual({});
    expect(rosterQuery({ member: 1, playerView: true })).toEqual({ member: "1", view: "player" });
  });

  it("writes changed and emptied filters, so they survive a reload", () => {
    expect(
      rosterQuery({
        filters: {
          ...noRosterFilters,
          rank: [5, 4],
          ascension: [0],
          championClasses: ["skill", "tech"],
        },
      }),
    ).toEqual({ stars: "", asc: "0", class: "skill,tech" });
  });

  it("round-trips through the parser", () => {
    const params = {
      member: 4,
      filters: {
        stars: [6],
        rank: [],
        ascension: [1, 0],
        championClasses: ["mystic" as const],
        toVerify: false,
      },
      sort: [{ key: "name" as const, direction: "desc" as const }],
    };
    const parsed = parseRosterParams(rosterQuery(params));
    expect(parsed.filters).toEqual(params.filters);
    expect(parsed.sort).toEqual(params.sort);
  });
});

describe("filters", () => {
  it("combines values of one filter as alternatives and different filters together", () => {
    const ids = (filters: Partial<RosterFilters>) =>
      applyRosterFilters(roster, { ...noRosterFilters, ...filters }).map((e) => e.id);
    expect(ids({ stars: [6], championClasses: ["tech"] })).toEqual([3, 4]);
    expect(ids({ stars: [7, 6], rank: [4, 5] })).toEqual([1, 2, 3, 4]);
    expect(ids({ ascension: [0], rank: [5] })).toEqual([3, 4]);
    expect(ids({})).toHaveLength(4);
  });

  it("applies the default filters: 7 stars at R4 or R5", () => {
    expect(applyRosterFilters(roster, defaultRosterFilters).map((e) => e.id)).toEqual([1, 2]);
  });

  it("tells whether filters are on or changed", () => {
    expect(hasActiveFilters(noRosterFilters)).toBe(false);
    expect(hasActiveFilters(defaultRosterFilters)).toBe(true);
    expect(hasChangedFilters(defaultRosterFilters)).toBe(false);
    expect(hasChangedFilters(noRosterFilters)).toBe(true);
  });

  it("toggles a value in a sorted list", () => {
    const desc = (a: number, b: number) => b - a;
    expect(toggleValue([7], 6, desc)).toEqual([7, 6]);
    expect(toggleValue([7, 6], 7, desc)).toEqual([6]);
  });
});

describe("rosterFacets", () => {
  it("counts each value, highest first, classes in game order", () => {
    const facets = rosterFacets(roster);
    expect(facets.stars).toEqual([
      { value: 7, count: 2 },
      { value: 6, count: 2 },
    ]);
    expect(facets.rank.map((f) => f.value)).toEqual([5, 4]);
    expect(facets.ascension).toEqual([
      { value: 1, count: 1 },
      { value: 0, count: 3 },
    ]);
    expect(facets.championClass.map((f) => f.value)).toEqual(["cosmic", "tech"]);
  });
});

describe("defaultRosterFiltersFor", () => {
  it("keeps the highest rarity and the highest rank of that rarity", () => {
    expect(defaultRosterFiltersFor(roster)).toEqual({
      ...defaultRosterFilters,
      stars: [7],
      rank: [5],
    });
  });

  it("takes the highest rank among the highest rarity only", () => {
    const entries = [entry({ id: 1, stars: 6, rank: 3 }), entry({ id: 2, stars: 5, rank: 5 })];
    expect(defaultRosterFiltersFor(entries)).toEqual({
      ...defaultRosterFilters,
      stars: [6],
      rank: [3],
    });
  });

  it("selects 6★ and R3 when a roster has 6★ R3 and 5★ R2", () => {
    const entries = [entry({ id: 1, stars: 6, rank: 3 }), entry({ id: 2, stars: 5, rank: 2 })];
    expect(defaultRosterFiltersFor(entries)).toEqual({
      ...defaultRosterFilters,
      stars: [6],
      rank: [3],
    });
  });

  it("selects only the highest rank when a 7★ roster has R5 and R4", () => {
    const entries = [entry({ id: 1, stars: 7, rank: 5 }), entry({ id: 2, stars: 7, rank: 4 })];
    expect(defaultRosterFiltersFor(entries).rank).toEqual([5]);
  });

  it("applies the only rarity and rank of a roster with just 5★ at R3", () => {
    const only = [entry({ id: 1, stars: 5, rank: 3 })];
    const defaults = defaultRosterFiltersFor(only);
    expect(defaults).toEqual({ ...defaultRosterFilters, stars: [5], rank: [3] });
    expect(applyRosterFilters(only, defaults)).toHaveLength(1);
  });

  it("never leaves an absent value active: removing the only present rank shows every champion", () => {
    const only = [entry({ id: 1, stars: 7, rank: 5 })];
    const defaults = defaultRosterFiltersFor(only);
    const afterRemoving = parseRosterParams({ rank: "" }, defaults).filters;
    expect(afterRemoving.rank).toEqual([]);
    expect(applyRosterFilters(only, afterRemoving)).toHaveLength(1);
  });

  it("has no defaults for an empty roster", () => {
    expect(defaultRosterFiltersFor([])).toEqual({ ...defaultRosterFilters, stars: [], rank: [] });
  });
});

describe("showFilterRow", () => {
  it("keeps a row with one value even when that value is switched off", () => {
    const sevenOnly = [entry({ id: 1, stars: 7 }), entry({ id: 2, stars: 7 })];
    const facets = rosterFacets(sevenOnly);
    expect(facets.stars).toEqual([{ value: 7, count: 2 }]);
    expect(showFilterRow(facets.stars)).toBe(true);
    // Filter removed: the 7★ chip is still there, so it can be picked again.
    expect(applyRosterFilters(sevenOnly, { ...noRosterFilters })).toHaveLength(2);
  });

  it("hides a row with no values", () => {
    expect(showFilterRow([])).toBe(false);
  });
});

describe("sortRoster", () => {
  it("sorts by stars, rank, signature, ascension, then name by default", () => {
    expect(sortRoster(roster).map((e) => e.id)).toEqual([1, 2, 4, 3]);
  });

  it("puts the chosen criteria first, in either direction, and falls back to the default", () => {
    expect(sortRoster(roster, [{ key: "name", direction: "asc" }])[0]!.name).toBe("Aaa");
    expect(sortRoster(roster, [{ key: "name", direction: "desc" }])[0]!.name).toBe("Champion 3");
    expect(sortRoster(roster, [{ key: "rank", direction: "asc" }]).map((e) => e.id)).toEqual([
      2, 1, 4, 3,
    ]);
    expect(
      sortRoster(roster, [
        { key: "class", direction: "asc" },
        { key: "signature", direction: "asc" },
      ]).map((e) => e.id),
    ).toEqual([1, 2, 3, 4]);
  });

  it("does not change its input", () => {
    const copy = [...roster];
    sortRoster(roster);
    expect(roster).toEqual(copy);
  });
});

describe("cycleSort", () => {
  it("adds a criterion first, flips it, then removes it", () => {
    const one = cycleSort(defaultRosterSort, "name");
    expect(one[0]).toEqual({ key: "name", direction: "asc" });
    expect(one).toHaveLength(5);
    const flipped = cycleSort(one, "name");
    expect(flipped[0]).toEqual({ key: "name", direction: "desc" });
    expect(cycleSort(flipped, "name")).toEqual(defaultRosterSort);
  });
});
