import { describe, expect, it } from "vitest";
import { readLineNumbers } from "./digits";
import { drawNumber, fillRect, solid } from "./test-images";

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
