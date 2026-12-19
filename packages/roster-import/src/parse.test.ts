import { describe, expect, it } from "vitest";
import { classFromHue, parseRankLine } from "./parse";

describe("parseRankLine", () => {
  it("reads rank and signature", () => {
    expect(parseRankLine("Rank 5 Sig. 200")).toEqual({ rank: 5, signature: 200 });
    expect(parseRankLine("Rank 4 Sig. 0")).toEqual({ rank: 4, signature: 0 });
  });
  it("trusts digits over the words around them", () => {
    expect(parseRankLine("Hank 3 5ig. 120")).toEqual({ rank: 3, signature: 120 });
  });
  it("rejects impossible values", () => {
    expect(parseRankLine("Rank 5 Sig. 299")).toEqual({ rank: 5, signature: null });
    expect(parseRankLine("Rank 9 Sig. 20")).toEqual({ rank: null, signature: 20 });
    expect(parseRankLine("Rank 12 Sig. 20")).toEqual({ rank: null, signature: 20 });
  });
  it("returns nothing for text without numbers", () => {
    expect(parseRankLine("aS")).toEqual({ rank: null, signature: null });
    expect(parseRankLine("")).toEqual({ rank: null, signature: null });
  });
});

describe("classFromHue", () => {
  it.each([
    [2, "skill"],
    [358, "skill"],
    [45, "mutant"],
    [120, "science"],
    [185, "cosmic"],
    [215, "tech"],
    [285, "mystic"],
  ])("hue %i is %s", (hue, expected) => {
    expect(classFromHue(hue)).toBe(expected);
  });
});
