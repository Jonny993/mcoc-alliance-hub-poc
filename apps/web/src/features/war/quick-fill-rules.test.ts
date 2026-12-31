import { describe, expect, it } from "vitest";

import {
  changedPicks,
  duplicateIds,
  firstEmptyNode,
  NODE_ORDER,
  nextNode,
  recentIds,
  stepNode,
} from "./quick-fill-rules";
import { saveWarDefendersSchema } from "./schema";

describe("duplicateIds", () => {
  it("finds champions picked twice and ignores cleared nodes", () => {
    expect(duplicateIds({ 1: 5, 2: 6, 3: 5, 4: null, 5: null })).toEqual(new Set([5]));
  });
});

describe("NODE_ORDER", () => {
  it("walks 1-9, 18-10, 19-27, 36-28, the islands (40-42, 37-39, 43-45), the diamond columns and the boss", () => {
    expect(NODE_ORDER.slice(0, 20)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 18, 17, 16, 15, 14, 13, 12, 11, 10, 19, 20,
    ]);
    expect(NODE_ORDER.slice(25, 29)).toEqual([26, 27, 36, 35]);
    expect(NODE_ORDER.slice(34, 38)).toEqual([29, 28, 40, 41]);
    expect(NODE_ORDER.slice(36, 45)).toEqual([40, 41, 42, 37, 38, 39, 43, 44, 45]);
    expect(NODE_ORDER.slice(-6)).toEqual([45, 46, 48, 47, 49, 50]);
    expect(NODE_ORDER).toHaveLength(50);
    expect(new Set(NODE_ORDER).size).toBe(50);
  });
});

describe("firstEmptyNode", () => {
  it("opens at the first empty node in walking order", () => {
    expect(firstEmptyNode(() => false)).toBe(1);
    expect(firstEmptyNode((n) => n <= 3)).toBe(4);
    expect(firstEmptyNode((n) => n <= 9)).toBe(18);
    expect(firstEmptyNode(() => true)).toBe(1);
  });
});

describe("nextNode and stepNode", () => {
  it("moves to the next empty node and wraps around", () => {
    const filled = (n: number) => n !== 3 && n !== 48;
    expect(nextNode(1, filled)).toBe(3);
    expect(nextNode(3, filled)).toBe(48);
    expect(nextNode(48, filled)).toBe(3);
  });
  it("steps along the order and stays within the map", () => {
    expect(stepNode(1, 1)).toBe(2);
    expect(stepNode(46, 1)).toBe(48);
    expect(stepNode(48, 1)).toBe(47);
    expect(stepNode(49, 1)).toBe(50);
    expect(stepNode(1, -1)).toBe(1);
    expect(stepNode(50, 1)).toBe(50);
    expect(nextNode(10, () => true)).toBe(19);
    expect(stepNode(9, 1)).toBe(18);
    expect(stepNode(10, -1)).toBe(11);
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
