import { describe, expect, it } from "vitest";

import { changedPicks, duplicateIds, nextNode, recentIds, searchByName } from "./quick-fill-rules";
import { saveWarDefendersSchema } from "./schema";

describe("duplicateIds", () => {
  it("finds champions picked twice and ignores cleared nodes", () => {
    expect(duplicateIds({ 1: 5, 2: 6, 3: 5, 4: null, 5: null })).toEqual(new Set([5]));
  });
});

describe("nextNode", () => {
  it("moves to the next empty node and wraps around", () => {
    const filled = (n: number) => n !== 2 && n < 49;
    expect(nextNode(1, filled)).toBe(2);
    expect(nextNode(2, filled)).toBe(49);
    expect(nextNode(50, filled)).toBe(2);
  });
  it("stays within the map when everything is filled", () => {
    expect(nextNode(10, () => true)).toBe(11);
    expect(nextNode(50, () => true)).toBe(50);
  });
});

describe("changedPicks", () => {
  it("keeps only what differs from the saved defenders", () => {
    expect(changedPicks({ 3: 9, 1: 4, 2: null, 5: null }, { 1: 4, 2: 7 })).toEqual([
      { node: 2, championId: null },
      { node: 3, championId: 9 },
    ]);
  });
});

describe("recentIds", () => {
  it("lists the latest picks first without repeats", () => {
    expect(recentIds([1, 2, 3, 2, 4], 3)).toEqual([4, 2, 3]);
  });
});

describe("saveWarDefendersSchema", () => {
  const base = { warId: "1", battlegroup: "2" };
  it("accepts picks and clears", () => {
    const parsed = saveWarDefendersSchema.safeParse({
      ...base,
      picks: JSON.stringify([
        { node: 1, championId: 4 },
        { node: 50, championId: null },
      ]),
    });
    expect(parsed.success).toBe(true);
  });
  it("rejects bad json, nodes out of range and repeated nodes", () => {
    expect(saveWarDefendersSchema.safeParse({ ...base, picks: "nope" }).success).toBe(false);
    expect(
      saveWarDefendersSchema.safeParse({
        ...base,
        picks: JSON.stringify([{ node: 51, championId: 1 }]),
      }).success,
    ).toBe(false);
    expect(
      saveWarDefendersSchema.safeParse({
        ...base,
        picks: JSON.stringify([
          { node: 1, championId: 1 },
          { node: 1, championId: 2 },
        ]),
      }).success,
    ).toBe(false);
    expect(saveWarDefendersSchema.safeParse({ ...base, picks: "[]" }).success).toBe(false);
  });
});

describe("searchByName", () => {
  const list = [
    { name: "Spider-Man" },
    { name: "Peter Spider (Noir)" },
    { name: "Mordo" },
    { name: "Capïtan" },
  ];
  it("ignores case, accents and punctuation", () => {
    expect(searchByName(list, "SPIDER man").map((c) => c.name)).toEqual(["Spider-Man"]);
    expect(searchByName(list, "captan")).toEqual([]);
    expect(searchByName(list, "capitan").map((c) => c.name)).toEqual(["Capïtan"]);
  });
  it("puts names starting with the first word first and returns nothing for an empty query", () => {
    expect(searchByName(list, "spider").map((c) => c.name)).toEqual([
      "Spider-Man",
      "Peter Spider (Noir)",
    ]);
    expect(searchByName(list, "  ")).toEqual([]);
  });
});
