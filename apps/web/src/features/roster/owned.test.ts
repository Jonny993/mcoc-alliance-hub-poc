import { describe, expect, it } from "vitest";

import { findOtherRarities, findOwned, ownedSummary } from "./owned";

const jessica = { championId: 1, stars: 7, rank: 5, signature: 200, ascension: 3 };

describe("findOwned", () => {
  it("finds the same champion at the same stars", () => {
    expect(findOwned([jessica], 1, 7)).toBe(jessica);
  });

  it("treats another rarity or champion as a separate entry", () => {
    expect(findOwned([jessica], 1, 6)).toBeUndefined();
    expect(findOwned([jessica], 2, 7)).toBeUndefined();
  });
});

describe("findOtherRarities", () => {
  it("lists the champion's other rarities, highest first", () => {
    const five = { ...jessica, stars: 5 };
    const six = { ...jessica, stars: 6 };
    const other = { ...jessica, championId: 2, stars: 4 };
    expect(findOtherRarities([five, jessica, other, six], 1, 7)).toEqual([six, five]);
  });
});

describe("ownedSummary", () => {
  it("shows rank, signature and ascension", () => {
    expect(ownedSummary(jessica)).toBe("R5 · sig 200 · A3");
  });

  it("leaves out a missing ascension", () => {
    expect(ownedSummary({ ...jessica, signature: 0, ascension: 0 })).toBe("R5 · sig 0");
  });
});
