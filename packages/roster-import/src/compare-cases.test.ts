import { describe, expect, it } from "vitest";
import { compareCards, type CardResult } from "./compare-cases";

const card = (champion: string, over: Partial<CardResult> = {}): CardResult => ({
  champion,
  stars: 7,
  rank: 4,
  signature: 200,
  ascension: 1,
  ...over,
});

describe("compareCards", () => {
  it("does not care about the order of the cards", () => {
    expect(compareCards([card("a"), card("b")], [card("b"), card("a")])).toEqual({
      worse: [],
      better: [],
    });
  });

  it("tells lost cards and cards that should not be there", () => {
    expect(compareCards([card("a")], [card("b")]).worse).toEqual([
      "lost: a 7* R4 S200 A1",
      "not expected: b 7* R4 S200 A1",
    ]);
  });

  it("calls a value that is now read better, and a changed or lost one worse", () => {
    const before = [card("a", { ascension: null }), card("b"), card("c")];
    const after = [card("a"), card("b", { signature: 20 }), card("c", { ascension: null })];
    expect(compareCards(before, after)).toEqual({
      better: ["a 7*: A? -> A1"],
      worse: ["b 7*: S200 -> S20", "c 7*: A1 -> A?"],
    });
  });

  it("counts a second copy of a card", () => {
    expect(compareCards([card("a")], [card("a"), card("a")]).worse).toHaveLength(1);
  });
});
