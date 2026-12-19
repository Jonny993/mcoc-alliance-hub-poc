import { clampRect } from "./image";
import type { Rect, RgbaImage } from "./types";

/**
 * Stars are silver when the champion is awakened and gold when it is not.
 * Counts the pixels of each colour inside the star row and returns the majority,
 * or null when there are too few star pixels to tell.
 */
export function readAwakened(image: RgbaImage, starRow: Rect): boolean | null {
  const r = clampRect(starRow, image);
  let silver = 0;
  let gold = 0;
  for (let y = r.y; y < r.y + r.height; y++) {
    for (let x = r.x; x < r.x + r.width; x++) {
      const i = (y * image.width + x) * 4;
      const red = image.data[i]!;
      const green = image.data[i + 1]!;
      const blue = image.data[i + 2]!;
      const max = Math.max(red, green, blue);
      const min = Math.min(red, green, blue);
      if (red > 200 && green > 150 && blue < 120 && red - blue > 100) gold++;
      else if (min > 115 && max - min < 80 && blue >= red - 10) silver++;
    }
  }
  if (silver + gold < 40) return null;
  return silver > gold;
}
