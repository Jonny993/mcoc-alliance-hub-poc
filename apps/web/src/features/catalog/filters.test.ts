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
  const champions = [
    { name: "Bishop", championClass: "mutant" as const, maxRarity: 6 },
    { name: "Abomination", championClass: "science" as const, maxRarity: 7 },
    { name: "Aegon", championClass: "skill" as const, maxRarity: 6 },
  ];

  it("reads criteria with their direction, like the roster", () => {
    expect(parseCatalogFilters({ sort: "name:desc,rarity,bogus,name" }).sort).toEqual([
      { key: "name", direction: "desc" },
      { key: "rarity", direction: "desc" },
    ]);
    expect(parseCatalogFilters({ sort: "name" }).sort).toEqual([{ key: "name", direction: "asc" }]);
  });

  it("writes only a non-default order to the URL", () => {
    expect(catalogQuery({ sort: defaultCatalogSort })).toEqual({});
    expect(catalogQuery({ sort: [{ key: "name", direction: "desc" }] })).toEqual({
      sort: "name:desc",
    });
  });

  it("sorts highest rarity first by default and flips with the direction", () => {
    expect(sortCatalog(champions).map((c) => c.name)).toEqual(["Abomination", "Aegon", "Bishop"]);
    expect(
      sortCatalog(champions, [{ key: "rarity", direction: "asc" }]).map((c) => c.name),
    ).toEqual(["Aegon", "Bishop", "Abomination"]);
    expect(sortCatalog(champions, [{ key: "name", direction: "desc" }]).map((c) => c.name)).toEqual(
      ["Bishop", "Aegon", "Abomination"],
    );
  });

  it("cycles a chip: first click adds it, second flips it, third removes it", () => {
    const once = cycleCatalogSort(defaultCatalogSort, "name");
    expect(once).toEqual([{ key: "name", direction: "asc" }, ...defaultCatalogSort]);
    const twice = cycleCatalogSort(once, "name");
    expect(twice[0]).toEqual({ key: "name", direction: "desc" });
    expect(cycleCatalogSort(twice, "name")).toEqual([...defaultCatalogSort]);
  });
});
