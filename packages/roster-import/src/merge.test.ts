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
    fingerprint: new Float32Array(8).fill(0),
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

  it("takes the digits read by shape over the text reader's, however well its portrait matched", () => {
    const [card] = mergeReadings([
      reading("dust", 7, {
        signature: 8,
        textRead: true,
        candidates: [{ id: "dust", score: 0.92 }],
      }),
      reading("dust", 7, { signature: 60, candidates: [{ id: "dust", score: 0.91 }] }),
    ]);
    expect(card).toMatchObject({ signature: 60, issues: [] });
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

  it("asks to check an ascension read with some doubt, unless another screenshot is sure of it", () => {
    const doubt = reading("dust", 7, { ascension: 3, ascensionDoubt: true });
    expect(mergeReadings([doubt])[0]?.issues).toEqual(["ascension-doubt"]);
    expect(mergeReadings([doubt, reading("dust", 7, { ascension: 3 })])[0]?.issues).toEqual([]);
  });

  describe("a row seen again with its art covered", () => {
    const row = (sourceIndex: number, y: number, ids: string[], signatures: number[]) =>
      ids.map((id, i) =>
        reading(id, 7, {
          sourceIndex,
          signature: signatures[i]!,
          box: { x: i * 100, y, width: 80, height: 45 },
          // The art tells nothing here: it is different for every sighting.
          fingerprint: Float32Array.from({ length: 8 }, (_, n) =>
            n === i + sourceIndex * 4 ? 1 : 0,
          ),
        }),
      );
    const clear = row(0, 300, ["dust", "korg", "void", "thing"], [200, 120, 80, 60]);

    it("joins the card taken for another champion when the rest of the row is the same", () => {
      const covered = row(1, 20, ["dust", "korg", "void", "yondu"], [200, 120, 80, 60]);
      for (const [i, card] of covered.slice(0, 3).entries()) {
        card.fingerprint = clear[i]!.fingerprint;
      }
      expect(mergeReadings([...clear, ...covered])).toHaveLength(4);
    });

    it("keeps it when its values differ, or when the row is another one", () => {
      const other = row(1, 20, ["dust", "korg", "void", "yondu"], [200, 120, 80, 100]);
      for (const [i, card] of other.slice(0, 3).entries()) {
        card.fingerprint = clear[i]!.fingerprint;
      }
      expect(mergeReadings([...clear, ...other])).toHaveLength(5);
      const next = row(1, 20, ["galan", "medusa", "okoye", "yondu"], [200, 120, 80, 60]);
      expect(mergeReadings([...clear, ...next])).toHaveLength(8);
    });
  });

  it("trusts a low score only when it is far ahead of the others", () => {
    const issues = (first: number, second: number) =>
      mergeReadings([
        reading("dust", 7, {
          candidates: [
            { id: "dust", score: first },
            { id: "korg", score: second },
          ],
        }),
      ])[0]?.issues;
    expect(issues(0.58, 0.31)).toEqual([]);
    expect(issues(0.58, 0.45)).toContain("low-confidence");
    expect(issues(0.44, 0.1)).toContain("low-confidence");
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

  it("joins a faded sighting guessed wrongly with the clean one by art similarity", () => {
    const art = new Float32Array([1, 0, 0, 0, 0, 0, 0, 0]);
    const clean = reading("blade", 6, { sourceIndex: 1, fingerprint: art });
    const faded = reading("luke", 6, {
      sourceIndex: 0,
      fingerprint: art,
      rank: null,
      signature: null,
      ascension: null,
      candidates: [
        { id: "luke", score: 0.75 },
        { id: "blade", score: 0.7 },
      ],
    });
    const merged = mergeReadings([faded, clean]);
    expect(merged).toHaveLength(1);
    expect(merged[0]).toMatchObject({ championId: "blade", rank: 5, signature: 200, ascension: 2 });
  });

  it("does not join sightings from the same screenshot", () => {
    const art = new Float32Array([1, 0, 0, 0, 0, 0, 0, 0]);
    const merged = mergeReadings([
      reading("a", 6, { sourceIndex: 0, fingerprint: art }),
      reading("b", 6, { sourceIndex: 0, fingerprint: art }),
    ]);
    expect(merged).toHaveLength(2);
  });

  it("keeps two cards that got the same guess but look clearly different", () => {
    const merged = mergeReadings([
      reading("a", 7, { sourceIndex: 0, fingerprint: new Float32Array([1, 0, 0, 0, 0, 0, 0, 0]) }),
      reading("a", 7, { sourceIndex: 1, fingerprint: new Float32Array([0, 1, 0, 0, 0, 0, 0, 0]) }),
    ]);
    expect(merged).toHaveLength(2);
  });

  it("never chains two cards of one screenshot into a single card", () => {
    const art = new Float32Array([1, 0, 0, 0, 0, 0, 0, 0]);
    const faded = reading("x", 7, {
      sourceIndex: 0,
      fingerprint: art,
      rank: null,
      signature: null,
    });
    const manThing = reading("manthing", 7, { sourceIndex: 1, fingerprint: art });
    const other = reading("other", 7, { sourceIndex: 1, fingerprint: art });
    const merged = mergeReadings([faded, manThing, other]);
    expect(merged).toHaveLength(2);
  });

  it("takes the champion from the clean sighting even when a faded one scored higher elsewhere", () => {
    const art = new Float32Array([1, 0, 0, 0, 0, 0, 0, 0]);
    const faded = reading("other", 7, {
      sourceIndex: 0,
      fingerprint: art,
      rank: null,
      signature: null,
      candidates: [{ id: "other", score: 0.97 }],
    });
    const clean = reading("manthing", 7, { sourceIndex: 1, fingerprint: art });
    const merged = mergeReadings([faded, clean]);
    expect(merged).toHaveLength(1);
    expect(merged[0]!.championId).toBe("manthing");
  });

  it("keeps a clean card whose art resembles a faded one of another champion", () => {
    const hercules = new Float32Array([1, 0, 0, 0, 0, 0, 0, 0]);
    const torch = new Float32Array([0.64, Math.sqrt(1 - 0.64 * 0.64), 0, 0, 0, 0, 0, 0]);
    const merged = mergeReadings([
      reading("hercules", 7, {
        sourceIndex: 0,
        fingerprint: hercules,
        rank: null,
        signature: null,
      }),
      reading("hercules", 7, { sourceIndex: 1, fingerprint: hercules }),
      reading("humantorch", 7, { sourceIndex: 2, fingerprint: torch }),
    ]);
    expect(merged.map((c) => c.championId).sort()).toEqual(["hercules", "humantorch"]);
  });

  it("does not join sightings in different columns, even with the same guess", () => {
    const art = new Float32Array([1, 0, 0, 0, 0, 0, 0, 0]);
    const merged = mergeReadings([
      reading("torch", 7, {
        sourceIndex: 0,
        fingerprint: art,
        rank: null,
        signature: null,
        box: { x: 1757, y: 0, width: 1, height: 1 },
      }),
      reading("torch", 7, {
        sourceIndex: 1,
        fingerprint: art,
        box: { x: 2165, y: 0, width: 1, height: 1 },
      }),
    ]);
    expect(merged).toHaveLength(2);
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
