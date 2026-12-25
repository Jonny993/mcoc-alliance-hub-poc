import { describe, expect, it } from "vitest";
import { hasAscensionCrest, readAscension } from "./ascension";
import { resample } from "./image";
import { fillRect, solid } from "./test-images";
import type { TextReader } from "./types";

const crest = { x: 10, y: 10, width: 36, height: 32 };
const GOLD: [number, number, number] = [220, 150, 60];

describe("hasAscensionCrest", () => {
  it("sees a crest with little gold, as on a small or dark screenshot", () => {
    const image = solid(60, 60, [40, 40, 40]);
    // 60 of 1152 pixels, about 5%: less than any real one.
    fillRect(image, 12, 14, 15, 4, GOLD);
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
    fillRect(image, 12, 12, 15, 4, GOLD);
    fillRect(image, 28 - Math.floor(width / 2), 20, width, 11, [white, white, white]);
    return image;
  };

  it("knows a 1 by its shape, however bright the screenshot is", async () => {
    for (const white of [150, 200, 255]) {
      // The text reader would get it wrong: it must not be asked.
      expect(await readAscension(withDigit(3, white), crest, digit, reader("4"))).toBe(1);
    }
  });

  it("asks the reader for a wider digit, and never accepts a 1 for it", async () => {
    const asked: string[] = [];
    expect(await readAscension(withDigit(9, 220), crest, digit, reader("2", asked))).toBe(2);
    expect(asked).toEqual(["234"]);
  });

  describe("on a small screenshot", () => {
    const smallCrest = { x: 8, y: 8, width: 19, height: 17 };
    const box = { x: 14, y: 12, width: 7, height: 9 };
    /** The strokes of a digit ("x y width height" in a box of 15x18) drawn four times bigger, then shrunk. */
    const shrunk = (strokes: string[]) => {
      const big = solid(240, 240, [40, 40, 40]);
      fillRect(big, 40, 38, 40, 8, GOLD);
      for (const stroke of strokes) {
        const [x, y, width, height] = stroke.split(" ").map(Number) as [
          number,
          number,
          number,
          number,
        ];
        fillRect(big, 63 + x, 59 + y, width, height, [230, 230, 230]);
      }
      return resample(big, { x: 0, y: 0, width: 240, height: 240 }, 60, 60);
    };
    const bars = ["0 0 15 4", "0 7 15 4", "0 14 15 4"];

    it.each([
      [1, ["5 0 5 18"]],
      [2, [...bars, "10 0 5 9", "0 9 5 9"]],
      [3, [...bars, "10 0 5 18"]],
    ])("tells a %i by where its ink lies", async (value, strokes) => {
      expect(await readAscension(shrunk(strokes), smallCrest, box, reader("4"))).toBe(value);
    });

    it("gives no answer for a plain spot", async () => {
      expect(await readAscension(shrunk([]), smallCrest, box, reader("4"))).toBeNull();
    });
  });

  it("returns null when there is a crest but no readable digit", async () => {
    expect(await readAscension(withDigit(9, 220), crest, digit, reader(""))).toBeNull();
  });
});
