import { describe, expect, it } from "vitest";

import {
  catalogQuery,
  cycleCatalogSort,
  defaultCatalogSort,
  parseCatalogFilters,
  sortCatalog,
} from "./filters";

describe("parseCatalogFilters", () => {
  it("reads a class and a search", () => {
    expect(parseCatalogFilters({ class: "mystic", q: "  doom " })).toEqual({
      championClass: "mystic",
      query: "doom",
      champion: undefined,
      sort: defaultCatalogSort,
    });
  });

  it("ignores unknown classes, empty searches and repeated params", () => {
    expect(parseCatalogFilters({ class: "superior", q: "" })).toEqual({
      championClass: undefined,
      query: undefined,
      champion: undefined,
      sort: defaultCatalogSort,
    });
    expect(parseCatalogFilters({ class: ["tech", "skill"] }).championClass).toBe("tech");
  });

  it("caps very long searches", () => {
    expect(parseCatalogFilters({ q: "x".repeat(200) }).query).toBeUndefined();
  });
});

describe("champion param", () => {
  it("accepts a slug and rejects anything else", () => {
    expect(parseCatalogFilters({ champion: "captain-america-wwii" }).champion).toBe(
      "captain-america-wwii",
    );
    expect(parseCatalogFilters({ champion: "<script>" }).champion).toBeUndefined();
  });
});

describe("catalogQuery", () => {
  it("keeps only the filters that are set", () => {
    expect(catalogQuery({ championClass: "tech" })).toEqual({ class: "tech" });
    expect(catalogQuery({ query: "spider", championClass: undefined })).toEqual({ q: "spider" });
    expect(catalogQuery({ championClass: "skill", champion: "okoye" })).toEqual({
      class: "skill",
      champion: "okoye",
    });
  });
});

describe("catalog sort", () => {
  it("reads criteria with their direction, like the roster", () => {
    expect(parseCatalogFilters({ sort: "rarity:asc,bogus,name,rarity" }).sort).toEqual([
      { key: "rarity", direction: "asc" },
      { key: "name", direction: "asc" },
    ]);
    expect(parseCatalogFilters({ sort: "rarity" }).sort).toEqual([
      { key: "rarity", direction: "desc" },
    ]);
  });

  it("writes only a non-default order to the URL", () => {
    expect(catalogQuery({ sort: defaultCatalogSort })).toEqual({});
    expect(catalogQuery({ sort: [{ key: "rarity", direction: "asc" }] })).toEqual({
      sort: "rarity:asc",
    });
  });

  it("sorts by prestige by default, highest first, then rarity and name", () => {
    const withPrestige = [
      { name: "Bishop", championClass: "mutant" as const, maxRarity: 6, maxPrestige: null },
      { name: "Aegon", championClass: "skill" as const, maxRarity: 6, maxPrestige: 40000 },
      { name: "Abomination", championClass: "science" as const, maxRarity: 7, maxPrestige: 47000 },
      { name: "Zed", championClass: "science" as const, maxRarity: 7, maxPrestige: 40000 },
    ];
    expect(sortCatalog(withPrestige).map((c) => c.name)).toEqual([
      "Abomination",
      "Aegon",
      "Zed",
      "Bishop",
    ]);
    expect(
      sortCatalog(withPrestige, [{ key: "rarity", direction: "desc" }]).map((c) => c.name),
    ).toEqual(["Abomination", "Zed", "Aegon", "Bishop"]);
  });

  it("cycles a chip: first click adds it, second flips it, third removes it", () => {
    const once = cycleCatalogSort(defaultCatalogSort, "rarity");
    expect(once[0]).toEqual({ key: "rarity", direction: "desc" });
    const twice = cycleCatalogSort(once, "rarity");
    expect(twice[0]).toEqual({ key: "rarity", direction: "asc" });
    expect(cycleCatalogSort(twice, "rarity")).toEqual([...defaultCatalogSort]);
  });
});
