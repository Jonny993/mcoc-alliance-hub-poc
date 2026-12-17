import { describe, expect, it } from "vitest";

import { catalogQuery, parseCatalogFilters } from "./filters";

describe("parseCatalogFilters", () => {
  it("reads a class and a search", () => {
    expect(parseCatalogFilters({ class: "mystic", q: "  doom " })).toEqual({
      championClass: "mystic",
      query: "doom",
    });
  });

  it("ignores unknown classes, empty searches and repeated params", () => {
    expect(parseCatalogFilters({ class: "superior", q: "" })).toEqual({
      championClass: undefined,
      query: undefined,
    });
    expect(parseCatalogFilters({ class: ["tech", "skill"] }).championClass).toBe("tech");
  });

  it("caps very long searches", () => {
    expect(parseCatalogFilters({ q: "x".repeat(200) }).query).toBeUndefined();
  });
});

describe("catalogQuery", () => {
  it("keeps only the filters that are set", () => {
    expect(catalogQuery({ championClass: "tech" })).toEqual({ class: "tech" });
    expect(catalogQuery({ query: "spider", championClass: undefined })).toEqual({ q: "spider" });
  });
});
