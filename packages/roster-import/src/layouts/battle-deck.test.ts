import { describe, expect, it } from "vitest";
import { drawNumber, fillRect, solid } from "../test-images";
import { battleDeckCroppedLayout, battleDeckLayout } from "./battle-deck";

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

  it("counts a last star that touches the light frame of the card", () => {
    const image = deck([
      { col: 0, row: 0, stars: 7 },
      { col: 1, row: 0, stars: 7 },
    ]);
    // Flat squares all look like the frame: give every star a dark centre.
    for (const col of [0, 1]) {
      for (let star = 0; star < 7; star++) {
        fillRect(image, 736 + col * 204 + star * 25 + 10, 372, 3, 3, [40, 40, 40]);
      }
    }
    // The frame is as light as a star and merges with the seventh one into a blob too big to be a star.
    fillRect(image, 736 + 204 + 6 * 25 + 23, 340, 20, 70, SILVER);
    expect(battleDeckLayout.detect(image).map((c) => c.stars)).toEqual([7, 7]);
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

  it("does not take the buttons above a short deck for cards", () => {
    const image = deck([
      { col: 0, row: 0, stars: 7 },
      { col: 1, row: 0, stars: 7 },
      { col: 2, row: 0, stars: 7 },
    ]);
    // Two light spots of a button, in line with a column of cards.
    fillRect(image, 736 + 7 * 204, 155, 23, 23, SILVER);
    fillRect(image, 736 + 7 * 204 + 25, 155, 23, 23, SILVER);
    expect(battleDeckLayout.detect(image)).toHaveLength(3);
  });

  it("also finds dimmed cards (champions already in the battle deck) and ignores the list on the left", () => {
    const image = deck([
      { col: 0, row: 0, stars: 7 },
      { col: 1, row: 0, stars: 7 },
      { col: 2, row: 0, stars: 7 },
      { col: 3, row: 0, stars: 7 },
    ]);
    // Cards 2 and 3 dimmed: grey stars, as drawn for a champion that is already drafted.
    for (const col of [2, 3]) {
      fillRect(image, 736 + col * 204, 362, 7 * 25, 23, [40, 40, 40]);
      for (let star = 0; star < 7; star++) {
        fillRect(image, 736 + col * 204 + star * 25, 362, 23, 23, [112, 118, 126]);
      }
    }
    // The drafted list on the left: a few rows of much bigger stars.
    for (let i = 0; i < 4; i++) {
      for (let star = 0; star < 7; star++) {
        fillRect(image, 308 + star * 22, 300 + i * 130, 22, 22, [200, 205, 215]);
      }
    }
    const cards = battleDeckLayout.detect(image);
    expect(cards).toHaveLength(4);
    expect(cards.every((c) => c.portrait.x > 700)).toBe(true);
  });

  it.each([
    ["one card left", 1],
    ["none left", 0],
  ])("finds the dimmed cards of a full deck, %s, next to a long drafted list", (_, bright) => {
    const image = deck([]);
    for (let n = 0; n < 24; n++) {
      const colour: [number, number, number] = n < 24 - bright ? [112, 118, 126] : SILVER;
      for (let star = 0; star < 7; star++) {
        const x = 736 + (n % 8) * 204 + star * 25;
        fillRect(image, x, 362 + Math.floor(n / 8) * 258, 23, 23, colour);
      }
    }
    // The drafted list: smaller stars, on rows of their own.
    for (let i = 0; i < 5; i++) {
      for (let star = 0; star < 7; star++) {
        fillRect(image, 314 + star * 20, 300 + i * 131, 18, 18, SILVER);
      }
    }
    const cards = battleDeckLayout.detect(image);
    expect(cards).toHaveLength(24);
    expect(cards.every((c) => c.stars === 7 && c.portrait.x > 700)).toBe(true);
  });
});

describe("battleDeckCroppedLayout", () => {
  /** Two rows of cards with nothing of the screen above and below: much wider than a screenshot. */
  function cutDown(withRankLines: boolean) {
    const image = solid(1700, 500, [40, 40, 40]);
    for (let n = 0; n < 16; n++) {
      const x = 40 + (n % 8) * 204;
      const y = 100 + Math.floor(n / 8) * 258;
      for (let star = 0; star < 7; star++) fillRect(image, x + star * 25, y, 23, 23, SILVER);
      if (!withRankLines) continue;
      // The rank line starts 12 pixels left of the centre of the first star and 15 below it.
      drawNumber(image, x + 49, "5", y + 26);
      drawNumber(image, x + 114, "151", y + 26);
    }
    return image;
  }

  it("finds a Battle Deck cut down to two rows", () => {
    const image = cutDown(true);
    // The stars are far too big for the height of the picture to be a whole screen.
    expect(battleDeckLayout.detect(image)).toEqual([]);
    const cards = battleDeckCroppedLayout.detect(image);
    expect(cards).toHaveLength(16);
    expect(cards.every((c) => c.stars === 7 && c.cropped)).toBe(true);
  });

  it("leaves alone cards without a rank line, as on the My Champions screen", () => {
    expect(battleDeckCroppedLayout.detect(cutDown(false))).toEqual([]);
  });
});
