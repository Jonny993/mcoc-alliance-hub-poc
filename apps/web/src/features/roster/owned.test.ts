import { describe, expect, it } from "vitest";

import { findOwned, ownedSummary } from "./owned";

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

describe("ownedSummary", () => {
  it("shows rank, signature and ascension", () => {
    expect(ownedSummary(jessica)).toBe("R5 · sig 200 · A3");
  });

  it("leaves out a missing ascension", () => {
    expect(ownedSummary({ ...jessica, signature: 0, ascension: 0 })).toBe("R5 · sig 0");
  });
});
