import { describe, expect, it } from "vitest";

import { catalogQuery, parseCatalogFilters } from "./filters";

describe("parseCatalogFilters", () => {
  it("reads a class and a search", () => {
    expect(parseCatalogFilters({ class: "mystic", q: "  doom " })).toEqual({
      championClass: "mystic",
      query: "doom",
      champion: undefined,
    });
  });

  it("ignores unknown classes, empty searches and repeated params", () => {
    expect(parseCatalogFilters({ class: "superior", q: "" })).toEqual({
      championClass: undefined,
      query: undefined,
      champion: undefined,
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
