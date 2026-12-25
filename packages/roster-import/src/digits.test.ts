import { describe, expect, it } from "vitest";
import { readLineNumbers } from "./digits";
import { fillRect, solid } from "./test-images";
import type { RgbaImage } from "./types";

/** Digits drawn with straight bars, like a clock: top, left up, right up, middle, left down, right down, bottom. */
const BARS: Record<string, string> = {
  "1": "0010010",
  "5": "1101011",
  "6": "1101111",
  "8": "1111111",
};
const WHITE: [number, number, number] = [250, 250, 250];

function drawNumber(image: RgbaImage, x: number, text: string) {
  for (const [i, digit] of [...text].entries()) {
    const left = x + Math.round(i * 13.5);
    const bars = BARS[digit]!;
    const across = (y: number) => fillRect(image, left, y, 11, 2, WHITE);
    const down = (dx: number, y: number) => fillRect(image, left + dx, y, 2, 8, WHITE);
    if (bars[0] === "1") across(4);
    if (bars[1] === "1") down(0, 4);
    if (bars[2] === "1") down(digit === "1" ? 5 : 9, 4);
    if (bars[3] === "1") across(10);
    if (bars[4] === "1") down(0, 11);
    if (bars[5] === "1") down(digit === "1" ? 5 : 9, 11);
    if (bars[6] === "1") across(17);
    // The ends of the open strokes.
    if (digit === "5") fillRect(image, left, 15, 2, 4, WHITE);
    if (digit === "6") fillRect(image, left + 9, 4, 2, 4, WHITE);
    // Round corners, as in the game.
    if (digit !== "1") {
      for (const dx of [0, 9]) {
        for (const y of [4, 17]) fillRect(image, left + dx, y, 2, 2, [130, 130, 130]);
      }
    }
  }
}

/** "Word 5 Word 151" with the words as grey bars. */
function drawLine(
  rank: string,
  signature: string,
  words: [number, number],
  numbers: [number, number],
) {
  const image = solid(200, 40, [40, 40, 40]);
  for (const x of words) {
    for (let i = 0; i < 3; i++) fillRect(image, x + i * 9, 8, 6, 9, [150, 150, 150]);
  }
  drawNumber(image, numbers[0], rank);
  drawNumber(image, numbers[1], signature);
  return image;
}

const line = { x: 0, y: 0, width: 180, height: 25 };

describe("readLineNumbers", () => {
  it("reads the numbers wherever the words of the language put them", () => {
    const short = drawLine("5", "151", [5, 75], [50, 115]);
    expect(readLineNumbers(short, line)).toEqual({ rank: 5, signature: 151 });
    const long = drawLine("6", "151", [5, 85], [58, 135]);
    expect(readLineNumbers(long, line)).toEqual({ rank: 6, signature: 151 });
  });

  it("reads a dimmed line next to the lighter border of the card", () => {
    const image = drawLine("5", "151", [5, 85], [58, 133]);
    for (let i = 0; i < image.data.length; i += 4) {
      for (let c = 0; c < 3; c++) image.data[i + c] = 22 + image.data[i + c]! * 0.35;
    }
    fillRect(image, 174, 0, 5, 40, [66, 66, 66]);
    expect(readLineNumbers(image, line)).toEqual({ rank: 5, signature: 151 });
  });

  it("tells a 6 from an 8", () => {
    expect(readLineNumbers(drawLine("5", "66", [5, 75], [50, 115]), line)?.signature).toBe(66);
    expect(readLineNumbers(drawLine("5", "88", [5, 75], [50, 115]), line)?.signature).toBe(88);
  });

  it("finds nothing on an empty or faded line", () => {
    expect(readLineNumbers(solid(200, 40, [40, 40, 40]), line)).toBeNull();
    const faded = solid(200, 40, [20, 20, 20]);
    fillRect(faded, 0, 0, 200, 4, [60, 60, 60]);
    expect(readLineNumbers(faded, line)).toBeNull();
  });
});
