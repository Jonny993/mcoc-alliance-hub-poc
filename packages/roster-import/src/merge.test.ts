import { describe, expect, it } from "vitest";
import { mergeReadings } from "./merge";
import type { CardReading } from "./types";

function reading(id: string, stars: number, extra: Partial<CardReading> = {}): CardReading {
  return {
    layout: "battle-deck",
    stars,
    rank: 5,
    signature: 200,
    ascension: 2,
    championClass: null,
    candidates: [
      { id, score: 0.9 },
      { id: "other", score: 0.5 },
    ],
    rankLineText: "Rank 5 Sig. 200",
    clipped: false,
    box: { x: 0, y: 0, width: 1, height: 1 },
    ...extra,
  };
}

describe("mergeReadings", () => {
  it("collapses the same card seen in overlapping screenshots", () => {
    const merged = mergeReadings([reading("dust", 7), reading("dust", 7), reading("korg", 7)]);
    expect(merged).toHaveLength(2);
    expect(merged.find((c) => c.championId === "dust")?.seen).toBe(2);
  });

  it("keeps the same champion at different rarities", () => {
    const merged = mergeReadings([reading("dust", 7), reading("dust", 6)]);
    expect(merged.map((c) => [c.championId, c.stars]).sort()).toEqual([
      ["dust", 6],
      ["dust", 7],
    ]);
  });

  it("prefers a fully readable sighting over a faded one", () => {
    const merged = mergeReadings([
      reading("dust", 7, { rank: null, signature: null, ascension: null }),
      reading("dust", 7),
    ]);
    expect(merged).toHaveLength(1);
    expect(merged[0]).toMatchObject({ rank: 5, signature: 200, ascension: 2, issues: [] });
  });

  it("flags cards that were never readable", () => {
    const [card] = mergeReadings([
      reading("dust", 7, { rank: null, signature: null, ascension: null }),
    ]);
    expect(card?.issues).toContain("unreadable");
  });

  it("flags disagreeing readings but not an unreadable crest", () => {
    const [a] = mergeReadings([reading("dust", 7), reading("dust", 7, { signature: 120 })]);
    expect(a?.issues).toContain("conflict");
    const [b] = mergeReadings([reading("dust", 7), reading("dust", 7, { ascension: null })]);
    expect(b?.issues).toEqual([]);
  });

  it("flags a portrait match that is not clearly ahead", () => {
    const [card] = mergeReadings([
      reading("dust", 7, {
        candidates: [
          { id: "dust", score: 0.8 },
          { id: "korg", score: 0.78 },
        ],
      }),
    ]);
    expect(card?.issues).toContain("low-confidence");
    expect(card?.alternatives).toEqual(["korg"]);
  });
});

describe("mergeReadings with the My Champions screen", () => {
  const screen = (id: string, stars: number, extra: Partial<CardReading> = {}) =>
    reading(id, stars, {
      layout: "my-champions",
      rank: null,
      signature: null,
      ascension: 2,
      awakened: true,
      ...extra,
    });

  it("keeps a card seen only on My Champions without calling it unreadable", () => {
    const [card] = mergeReadings([screen("dust", 7)]);
    expect(card).toMatchObject({
      rank: null,
      signature: null,
      ascension: 2,
      awakened: true,
      source: "my-champions",
      issues: [],
    });
  });

  it("takes rank and signature from the Battle Deck and the rest from either screen", () => {
    const [card] = mergeReadings([
      screen("dust", 7, { awakened: false }),
      reading("dust", 7, { rank: 4, signature: 150, ascension: null }),
    ]);
    expect(card).toMatchObject({
      rank: 4,
      signature: 150,
      ascension: 2,
      awakened: false,
      source: "battle-deck",
      seen: 2,
    });
  });

  it("flags a My Champions card that is cut off", () => {
    const [card] = mergeReadings([screen("dust", 7, { clipped: true })]);
    expect(card?.issues).toContain("clipped");
  });

  it("keeps the same champion at another rarity as a separate card", () => {
    expect(mergeReadings([screen("dust", 7), screen("dust", 6)])).toHaveLength(2);
  });
});
