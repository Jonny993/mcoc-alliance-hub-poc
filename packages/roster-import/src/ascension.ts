import { clampRect, prepareForOcr } from "./image";
import type { Rect, RgbaImage, TextReader } from "./types";

/** True when the winged badge is there: its wings are gold, nothing else near it is. */
export function hasAscensionCrest(image: RgbaImage, crest: Rect): boolean {
  const r = clampRect(crest, image);
  if (r.width === 0 || r.height === 0) return false;
  let gold = 0;
  for (let y = r.y; y < r.y + r.height; y++) {
    for (let x = r.x; x < r.x + r.width; x++) {
      const i = (y * image.width + x) * 4;
      const red = image.data[i]!;
      const green = image.data[i + 1]!;
      const blue = image.data[i + 2]!;
      if (red > 170 && green > 110 && blue < 110 && red - blue > 90) gold++;
    }
  }
  return gold / (r.width * r.height) > 0.08;
}

/** Scale, padding (in pixels) and polarity to try, in order. One digit on a coloured disc is hard for OCR, and no single setting reads them all. */
const ATTEMPTS = [
  { scale: 4, pad: 0 },
  { scale: 8, pad: 6 },
  { scale: 6, pad: 3 },
] as const;

/**
 * Reads the ascension level on the badge: 0 when there is no badge, the digit
 * when it can be read, null when there is a badge whose digit could not be read.
 */
export async function readAscension(
  image: RgbaImage,
  crest: Rect,
  digit: Rect,
  reader: TextReader,
  maxLevel = 4,
): Promise<number | null> {
  if (!hasAscensionCrest(image, crest)) return 0;
  for (const { scale, pad } of ATTEMPTS) {
    const area = {
      x: digit.x - pad,
      y: digit.y - pad,
      width: digit.width + 2 * pad,
      height: digit.height + 2 * pad,
    };
    const text = await reader.read(prepareForOcr(image, area, scale, true), {
      whitelist: "0123456789",
    });
    const level = Number(text.match(/\d/)?.[0]);
    if (level >= 1 && level <= maxLevel) return level;
  }
  return null;
}
