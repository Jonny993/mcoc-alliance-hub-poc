import { describe, expect, it } from "vitest";

import {
  filterRelics,
  parseRelicParams,
  relicBoosts,
  relicQuery,
  type RelicSummary,
} from "./filters";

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
  boosts: [],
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

describe("relicBoosts", () => {
  const boost = (name: string) => ({ name, icon: null });
  const names = (relicType: string, picked: Record<string, number>) =>
    relicBoosts(
      {
        relicType,
        abilities: ["Clobber", "Stubborn"].map(boost),
        attributes: ["Regen Up", "Resist Up", "Resist Down"].map(boost),
      },
      (name) => picked[name] ?? 0,
    ).map(({ name }) => name);

  it("fills the three places of a Battlecast with the most recommended", () => {
    expect(names("Battlecast", { Stubborn: 4, "Resist Down": 15, "Resist Up": 8 })).toEqual([
      "Stubborn",
      "Resist Down",
      "Resist Up",
    ]);
  });

  it("takes the first ones when nothing is recommended", () => {
    expect(names("Battlecast", {})).toEqual(["Clobber", "Regen Up", "Resist Up"]);
  });

  it("keeps the two stats of a Statcast", () => {
    expect(names("Statcast", { "Regen Up": 9 })).toEqual(["Clobber", "Stubborn"]);
  });
});

describe("filterRelics", () => {
  it("puts the highest prestige first, then the most recommended, unknown values last", () => {
    expect(ids({})).toEqual([2, 1, 3, 4]);
  });

  it("sorts by type, then by prestige", () => {
    expect(ids({ sort: [{ key: "type", direction: "asc" }] })).toEqual([3, 2, 1, 4]);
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
