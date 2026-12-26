import { describe, expect, it } from "vitest";

import { formatPrestige, playerPrestige } from "./prestige";

const entry = (championId: number, prestige: number | null) => ({ championId, prestige });

describe("playerPrestige", () => {
  it("averages the 30 highest champions", () => {
    const entries = Array.from({ length: 35 }, (_, index) => entry(index, 1000 + index));
    // The 30 highest are 1005..1034.
    expect(playerPrestige(entries)).toEqual({ value: 1020, counted: 30, missing: 0 });
  });

  it("averages everything when there are fewer than 30", () => {
    expect(playerPrestige([entry(1, 100), entry(2, 201)])).toEqual({
      value: 151,
      counted: 2,
      missing: 0,
    });
  });

  it("counts a champion once, with its best version", () => {
    expect(playerPrestige([entry(1, 100), entry(1, 300), entry(2, 200)])).toEqual({
      value: 250,
      counted: 2,
      missing: 0,
    });
  });

  it("leaves out entries without data and counts them", () => {
    expect(playerPrestige([entry(1, 100), entry(2, null)])).toEqual({
      value: 100,
      counted: 1,
      missing: 1,
    });
  });

  it("has no value without any data", () => {
    expect(playerPrestige([])).toEqual({ value: null, counted: 0, missing: 0 });
    expect(playerPrestige([entry(1, null)])).toEqual({ value: null, counted: 0, missing: 1 });
  });
});

describe("formatPrestige", () => {
  it("groups thousands and shows a dash for no value", () => {
    expect(formatPrestige(40600)).toBe("40,600");
    expect(formatPrestige(null)).toBe("–");
  });
});
