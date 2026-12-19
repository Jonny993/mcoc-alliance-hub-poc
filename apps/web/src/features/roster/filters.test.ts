import { describe, expect, it } from "vitest";

import {
  applyRosterFilters,
  hasRosterFilters,
  parseRosterParams,
  rosterFacets,
  rosterQuery,
  sortRoster,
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
  it("reads valid values", () => {
    expect(
      parseRosterParams({ member: "12", stars: "7", rank: "5", asc: "0", class: "tech" }),
    ).toEqual({
      member: 12,
      stars: 7,
      rank: 5,
      ascension: 0,
      championClass: "tech",
      playerView: undefined,
    });
    expect(parseRosterParams({ view: "player" }).playerView).toBe(true);
    expect(parseRosterParams({ view: "admin" }).playerView).toBeUndefined();
  });

  it("ignores invalid, out-of-range and empty values", () => {
    expect(
      parseRosterParams({ member: "abc", stars: "9", rank: "", asc: "-1", class: "nope" }),
    ).toEqual({
      member: undefined,
      stars: undefined,
      rank: undefined,
      ascension: undefined,
      championClass: undefined,
      playerView: undefined,
    });
  });

  it("uses the first value of a repeated parameter", () => {
    expect(parseRosterParams({ stars: ["6", "7"] }).stars).toBe(6);
  });
});

describe("entries to verify", () => {
  const mixed = [
    entry({ id: 1 }),
    entry({ id: 2, rankEstimated: true }),
    entry({ id: 3, signatureEstimated: true }),
  ];

  it("reads and writes the filter in the URL", () => {
    expect(parseRosterParams({ verify: "1" }).toVerify).toBe(true);
    expect(parseRosterParams({ verify: "yes" }).toVerify).toBeUndefined();
    expect(rosterQuery({ toVerify: true })).toEqual({ verify: "1" });
    expect(rosterQuery({})).toEqual({});
    expect(hasRosterFilters({ toVerify: true })).toBe(true);
  });

  it("keeps only the entries with a guessed rank or signature", () => {
    expect(applyRosterFilters(mixed, { toVerify: true }).map((e) => e.id)).toEqual([2, 3]);
    expect(applyRosterFilters(mixed, {}).map((e) => e.id)).toEqual([1, 2, 3]);
  });
});

describe("rosterQuery", () => {
  it("keeps zero values and leaves out unset ones", () => {
    expect(rosterQuery({ member: 3, ascension: 0, championClass: "skill" })).toEqual({
      member: "3",
      asc: "0",
      class: "skill",
    });
    expect(rosterQuery({})).toEqual({});
    expect(rosterQuery({ member: 1, playerView: true })).toEqual({ member: "1", view: "player" });
  });
});

describe("applyRosterFilters", () => {
  it("combines filters", () => {
    expect(
      applyRosterFilters(roster, { stars: 6, championClass: "tech" }).map((e) => e.id),
    ).toEqual([3, 4]);
    expect(applyRosterFilters(roster, { ascension: 0, rank: 5 }).map((e) => e.id)).toEqual([3, 4]);
    expect(applyRosterFilters(roster, {})).toHaveLength(4);
  });

  it("tells whether any filter is on", () => {
    expect(hasRosterFilters({})).toBe(false);
    expect(hasRosterFilters({ ascension: 0 })).toBe(true);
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

describe("sortRoster", () => {
  it("sorts by stars, rank, signature, ascension, then name", () => {
    expect(sortRoster(roster).map((e) => e.id)).toEqual([1, 2, 4, 3]);
  });

  it("puts the chosen key first", () => {
    expect(sortRoster(roster, "signature").map((e) => e.id)[0]).toBe(
      roster.find((e) => e.signature === Math.max(...roster.map((r) => r.signature)))!.id,
    );
    expect(sortRoster(roster, "name")[0]!.name).toBe("Aaa");
  });

  it("does not change its input", () => {
    const copy = [...roster];
    sortRoster(roster);
    expect(roster).toEqual(copy);
  });
});
