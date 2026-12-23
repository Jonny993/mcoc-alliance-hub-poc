import { describe, expect, it } from "vitest";
import { hasAscensionCrest, readAscension } from "./ascension";
import { fillRect, solid } from "./test-images";
import type { TextReader } from "./types";

const crest = { x: 10, y: 10, width: 36, height: 32 };
const GOLD: [number, number, number] = [220, 150, 60];

describe("hasAscensionCrest", () => {
  it("sees a crest with little gold, as on a small or dark screenshot", () => {
    const image = solid(60, 60, [40, 40, 40]);
    // 45 of 1152 pixels, about 4%: the least seen on full-size screenshots.
    fillRect(image, 12, 14, 15, 3, GOLD);
    expect(hasAscensionCrest(image, crest)).toBe(true);
  });

  it("sees none on a card without a crest", () => {
    expect(hasAscensionCrest(solid(60, 60, [40, 40, 40]), crest)).toBe(false);
  });
});

describe("readAscension", () => {
  const digit = { x: 21, y: 17, width: 14, height: 17 };
  const reader = (answer: string, asked: string[] = []): TextReader => ({
    read: async (_image, { whitelist }) => {
      asked.push(whitelist);
      return answer;
    },
  });
  /** A crest whose digit is a box of the given width, in a white of the given strength. */
  const withDigit = (width: number, white: number) => {
    const image = solid(60, 60, [40, 40, 40]);
    fillRect(image, 12, 12, 15, 3, GOLD);
    fillRect(image, 28 - Math.floor(width / 2), 20, width, 11, [white, white, white]);
    return image;
  };

  it("knows a 1 by its shape, however bright the screenshot is", async () => {
    for (const white of [150, 200, 255]) {
      // The text reader would get it wrong: it must not be asked.
      expect(await readAscension(withDigit(4, white), crest, digit, reader("4"))).toBe(1);
    }
  });

  it("asks the reader for a wider digit, and never accepts a 1 for it", async () => {
    const asked: string[] = [];
    expect(await readAscension(withDigit(9, 220), crest, digit, reader("2", asked))).toBe(2);
    expect(asked).toEqual(["234"]);
  });

  it("returns null when there is a crest but no readable digit", async () => {
    expect(await readAscension(withDigit(9, 220), crest, digit, reader(""))).toBeNull();
  });
});
