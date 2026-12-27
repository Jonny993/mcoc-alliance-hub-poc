import { describe, expect, it } from "vitest";

import { filterRelics, parseRelicParams, relicQuery, type RelicSummary } from "./filters";

const relic = (sourceId: number, extra: Partial<RelicSummary>): RelicSummary => ({
  sourceId,
  name: `Relic ${sourceId}`,
  image: null,
  relicType: "Statcast",
  championClass: "tech",
  abilities: [
    { name: "Armor", icon: "armor" },
    { name: "Critical Rating", icon: "precision" },
  ],
  rarities: [5, 6, 7],
  releaseDate: "2025-08-13",
  topPrestige: 3400,
  champions: 1,
  ...extra,
});

const all = [
  relic(1, { champions: 2 }),
  relic(2, {
    champions: 9,
    abilities: [
      { name: "Block Proficiency", icon: "bulwark" },
      { name: "Armor", icon: "armor" },
    ],
  }),
  relic(3, {
    name: "Storm Battlecast",
    relicType: "Battlecast",
    championClass: "mutant",
    abilities: [{ name: "Armor", icon: "armor" }],
    rarities: [3, 4, 5, 6],
    topPrestige: null,
    releaseDate: "2022-11-23",
  }),
  relic(4, {
    name: "Helper",
    championClass: null,
    rarities: [1],
    releaseDate: "2026-12-07",
    topPrestige: null,
  }),
];
const ids = (filters: Parameters<typeof filterRelics>[1]) =>
  filterRelics(all, filters).relics.map((entry) => entry.sourceId);

describe("filterRelics", () => {
  it("puts Battlecasts before Statcasts, then the highest prestige and the most recommended", () => {
    expect(ids({})).toEqual([3, 2, 1, 4]);
  });

  it("leaves the type out when another order is chosen, unknown prestige last", () => {
    expect(ids({ sort: [{ key: "prestige", direction: "desc" }] })).toEqual([2, 1, 3, 4]);
    expect(ids({ sort: [{ key: "type", direction: "desc" }] })).toEqual([2, 1, 4, 3]);
  });

  it("filters by class, open to every class included, type and rarity", () => {
    expect(ids({ relicClass: "mutant" })).toEqual([3]);
    expect(ids({ relicClass: "all" })).toEqual([4]);
    expect(ids({ type: "Battlecast" })).toEqual([3]);
    expect(ids({ rarity: 7 })).toEqual([2, 1]);
  });

  it("tells the main stat from the second, on a Statcast only", () => {
    expect(ids({ main: "Armor" })).toEqual([1, 4]);
    expect(ids({ second: "Armor" })).toEqual([2]);
  });

  it("searches names and stats", () => {
    expect(ids({ query: "storm" })).toEqual([3]);
    expect(ids({ query: "block" })).toEqual([2]);
  });

  it("sorts by release", () => {
    expect(ids({ sort: [{ key: "released", direction: "desc" }] })[0]).toBe(4);
  });

  it("keeps every value as a chip and counts what is left with the other filters", () => {
    const { facets } = filterRelics(all, { relicClass: "tech", rarity: 7 });
    expect(facets.type).toEqual([
      { value: "Statcast", count: 2 },
      { value: "Battlecast", count: 0 },
    ]);
    expect(facets.rarity.map((entry) => entry.value)).toEqual([7, 6, 5, 4, 3, 1]);
    expect(facets.relicClass.find((entry) => entry.value === "mutant")?.count).toBe(0);
  });
});

describe("relic params", () => {
  it("survive the trip through the URL", () => {
    const params = parseRelicParams({ class: "all", rarity: "6", main: "Armor", relic: "29" });
    expect(params).toMatchObject({ relicClass: "all", rarity: 6, main: "Armor", relic: 29 });
    expect(relicQuery(params)).toEqual({ class: "all", rarity: "6", main: "Armor", relic: "29" });
  });

  it("ignore what makes no sense", () => {
    expect(
      relicQuery(parseRelicParams({ class: "x", rarity: "many", relic: "-1", show: "5" })),
    ).toEqual({});
  });
});
