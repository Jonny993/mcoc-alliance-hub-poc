import { describe, expect, it } from "vitest";

import { readAwakened } from "../awakened";
import type { RgbaImage } from "../types";
import { myChampionsLayout } from "./my-champions";

/** A half-size copy of the reference screenshot (2556x1179): all measures are halved. */
const WIDTH = 1278;
const HEIGHT = 590;
const PITCH = 18.65;
const STAR = 10;
const CARD_PITCH = 171.7;
const FIRST_CENTRE = 209.5;
const ROWS = [248.5, 414.5];

type Colour = [number, number, number];
const SILVER: Colour = [180, 205, 220];
const GOLD: Colour = [240, 190, 40];

function blank(): RgbaImage {
  const data = new Uint8Array(WIDTH * HEIGHT * 4);
  for (let i = 0; i < data.length; i += 4) {
    data[i] = 30;
    data[i + 1] = 20;
    data[i + 2] = 45;
    data[i + 3] = 255;
  }
  return { width: WIDTH, height: HEIGHT, data };
}

function fill(image: RgbaImage, x: number, y: number, w: number, h: number, colour: Colour) {
  for (let j = Math.round(y); j < Math.round(y + h); j++) {
    for (let i = Math.round(x); i < Math.round(x + w); i++) {
      const p = (j * image.width + i) * 4;
      image.data[p] = colour[0];
      image.data[p + 1] = colour[1];
      image.data[p + 2] = colour[2];
    }
  }
}

/** Draws the stars of one card, centred on the card. `skip` lists stars that are lost in the art. */
function drawStars(
  image: RgbaImage,
  column: number,
  row: number,
  stars: number,
  colour: Colour,
  skip: number[] = [],
) {
  const centre = FIRST_CENTRE + column * CARD_PITCH;
  for (let n = 0; n < stars; n++) {
    if (skip.includes(n)) continue;
    const x = centre + (n - (stars - 1) / 2) * PITCH;
    fill(image, x - STAR / 2, ROWS[row]! - STAR / 2, STAR, STAR, colour);
  }
}

describe("myChampionsLayout", () => {
  it("counts the stars of every card, whatever the rarity", () => {
    const image = blank();
    const stars = [7, 6, 5, 4, 3, 7];
    stars.forEach((n, column) => drawStars(image, column, 0, n, SILVER));
    stars.forEach((n, column) => drawStars(image, column, 1, 7 - n + 1, SILVER));
    const cards = myChampionsLayout.detect(image).filter((c) => !c.clipped);
    expect(cards.map((c) => c.stars)).toEqual([...stars, ...stars.map((n) => 7 - n + 1)]);
    expect(new Set(cards.map((c) => c.layout))).toEqual(new Set(["my-champions"]));
  });

  it("still counts correctly when stars are lost against bright art", () => {
    const image = blank();
    for (let column = 0; column < 6; column++) drawStars(image, column, 0, 7, SILVER);
    for (let column = 0; column < 6; column++) drawStars(image, column, 1, 7, SILVER);
    // Card 5 of the first row: its three middle stars are not found.
    const lossy = blank();
    for (let column = 0; column < 6; column++) {
      drawStars(lossy, column, 0, 7, SILVER, column === 4 ? [2, 3, 4] : []);
      drawStars(lossy, column, 1, 7, SILVER);
    }
    expect(myChampionsLayout.detect(lossy).map((c) => c.stars)).toEqual(
      myChampionsLayout.detect(image).map((c) => c.stars),
    );
    expect(myChampionsLayout.detect(lossy)[4]!.stars).toBe(7);
  });

  it("flags a card whose rating row falls off the screen", () => {
    const image = blank();
    for (let column = 0; column < 6; column++) {
      drawStars(image, column, 0, 7, SILVER);
      drawStars(image, column, 1, 7, SILVER);
    }
    // A third row whose stars sit right at the bottom edge.
    for (let column = 0; column < 6; column++) {
      const centre = FIRST_CENTRE + column * CARD_PITCH;
      for (let n = 0; n < 7; n++) {
        fill(image, centre + (n - 3) * PITCH - STAR / 2, 575, STAR, STAR, SILVER);
      }
    }
    const cards = myChampionsLayout.detect(image);
    expect(cards.filter((c) => c.clipped).length).toBe(6);
    expect(cards.filter((c) => !c.clipped).length).toBe(12);
  });

  it("adds a last row whose stars are cut off, placed from the rows above it", () => {
    const image = blank();
    for (let column = 0; column < 6; column++) {
      drawStars(image, column, 0, 6, SILVER);
      drawStars(image, column, 1, 6, SILVER);
    }
    const cards = myChampionsLayout.detect(image);
    const hidden = cards.filter((c) => c.clipped);
    expect(hidden).toHaveLength(6);
    // Only the portrait is known: no class, badge or name, and the rarity is the usual one.
    expect(hidden.every((c) => c.stars === cards[0]!.stars)).toBe(true);
    expect(hidden.every((c) => c.classIcon === null && !c.nameLine)).toBe(true);
    const [row1, row2] = [cards[0]!, cards[6]!];
    expect(hidden[0]!.portrait.y - row2.portrait.y).toBeCloseTo(
      row2.portrait.y - row1.portrait.y,
      -1,
    );
    expect(hidden[1]!.portrait.x).toBe(cards[1]!.portrait.x);
  });

  it("does not take a screen with smaller stars for this one", () => {
    // Same grid drawn at 0.68 of the star pitch: the proportions of the Battle Deck.
    const image = blank();
    const small = PITCH * 0.68;
    for (const y of ROWS) {
      for (let column = 0; column < 8; column++) {
        for (let n = 0; n < 7; n++) {
          const x = 60 + column * 150 + n * small;
          fill(image, x, y, 7, 7, SILVER);
        }
      }
    }
    expect(myChampionsLayout.detect(image)).toEqual([]);
  });

  it("finds nothing on a screen without stars", () => {
    expect(myChampionsLayout.detect(blank())).toEqual([]);
  });

  it("puts the name line under the stars and the badge to the right of the rating", () => {
    const image = blank();
    for (let column = 0; column < 6; column++) drawStars(image, column, 0, 7, SILVER);
    const [card] = myChampionsLayout.detect(image);
    const starsBottom = card!.starRow!.y + card!.starRow!.height;
    expect(card!.nameLine!.y).toBeGreaterThan(starsBottom);
    expect(card!.ascensionCrest!.x).toBeGreaterThan(card!.classIcon!.x);
    expect(card!.ascensionDigit!.y).toBeGreaterThan(card!.nameLine!.y);
  });
});

describe("readAwakened", () => {
  it("reads silver stars as awakened and gold stars as not awakened", () => {
    const image = blank();
    drawStars(image, 0, 0, 7, SILVER);
    drawStars(image, 1, 0, 7, GOLD);
    const [silver, gold] = myChampionsLayout.detect(image);
    expect(readAwakened(image, silver!.starRow!)).toBe(true);
    expect(readAwakened(image, gold!.starRow!)).toBe(false);
  });

  it("gives up when there are no stars to look at", () => {
    const image = blank();
    expect(readAwakened(image, { x: 10, y: 10, width: 100, height: 10 })).toBeNull();
  });
});
