import { describe, expect, it } from "vitest";
import { fillRect, solid } from "../test-images";
import { battleDeckLayout } from "./battle-deck";

const SILVER: [number, number, number] = [200, 220, 235];

/** A screenshot-sized image with rows of silver "stars" (squares) laid out like the Battle Deck grid. */
function deck(cards: { col: number; row: number; stars: number }[]) {
  const image = solid(2556, 1179, [40, 40, 40]);
  for (const { col, row, stars } of cards) {
    for (let s = 0; s < stars; s++) {
      fillRect(image, 736 + col * 204 + s * 25, 362 + row * 258, 23, 23, SILVER);
    }
  }
  return image;
}

describe("battleDeckLayout", () => {
  it("finds the cards and counts their stars", () => {
    const image = deck([
      { col: 0, row: 0, stars: 7 },
      { col: 1, row: 0, stars: 6 },
      { col: 2, row: 0, stars: 7 },
      { col: 0, row: 1, stars: 7 },
      { col: 1, row: 1, stars: 7 },
    ]);
    const cards = battleDeckLayout.detect(image);
    expect(cards.map((c) => c.stars).sort()).toEqual([6, 7, 7, 7, 7]);
    const first = cards.find((c) => c.portrait.x < 750 && c.portrait.y < 400)!;
    expect(first.layout).toBe("battle-deck");
    // The text line sits below the stars, the portrait above them.
    expect(first.rankLine.y).toBeGreaterThan(first.portrait.y + first.portrait.height);
    expect(first.clipped).toBe(false);
  });

  it("returns nothing for an image without stars", () => {
    expect(battleDeckLayout.detect(solid(2556, 1179, [30, 30, 30]))).toEqual([]);
  });

  it("ignores a lone light blob that is not on the card grid", () => {
    const image = deck([
      { col: 0, row: 0, stars: 7 },
      { col: 1, row: 0, stars: 7 },
      { col: 0, row: 1, stars: 7 },
      { col: 1, row: 1, stars: 7 },
    ]);
    fillRect(image, 1000, 300, 23, 23, SILVER);
    fillRect(image, 1025, 300, 23, 23, SILVER);
    expect(battleDeckLayout.detect(image)).toHaveLength(4);
  });
});
