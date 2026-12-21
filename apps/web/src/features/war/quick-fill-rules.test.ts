import { describe, expect, it } from "vitest";

import {
  changedPicks,
  duplicateIds,
  NODE_ORDER,
  nextNode,
  recentIds,
  searchByName,
  stepNode,
} from "./quick-fill-rules";
import { saveWarDefendersSchema } from "./schema";

describe("duplicateIds", () => {
  it("finds champions picked twice and ignores cleared nodes", () => {
    expect(duplicateIds({ 1: 5, 2: 6, 3: 5, 4: null, 5: null })).toEqual(new Set([5]));
  });
});

describe("NODE_ORDER", () => {
  it("walks the paths column by column, then the rest of the map", () => {
    expect(NODE_ORDER.slice(0, 9)).toEqual([1, 10, 19, 28, 2, 11, 20, 29, 3]);
    expect(NODE_ORDER.slice(32, 40)).toEqual([9, 18, 27, 36, 37, 38, 39, 40]);
    expect(NODE_ORDER.slice(36, 41)).toEqual([37, 38, 39, 40, 41]);
    expect(NODE_ORDER.slice(-6)).toEqual([45, 46, 48, 47, 49, 50]);
    expect(NODE_ORDER).toHaveLength(50);
    expect(new Set(NODE_ORDER).size).toBe(50);
  });
});

describe("nextNode and stepNode", () => {
  it("moves to the next empty node in path order and wraps around", () => {
    const filled = (n: number) => n !== 19 && n !== 3;
    expect(nextNode(1, filled)).toBe(19);
    expect(nextNode(19, filled)).toBe(3);
    expect(nextNode(3, filled)).toBe(19);
  });
  it("steps along the order and stays within the map", () => {
    expect(stepNode(1, 1)).toBe(10);
    expect(stepNode(28, 1)).toBe(2);
    expect(stepNode(2, -1)).toBe(28);
    expect(stepNode(1, -1)).toBe(1);
    expect(stepNode(50, 1)).toBe(50);
    expect(nextNode(10, () => true)).toBe(19);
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
