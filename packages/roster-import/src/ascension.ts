import { clampRect, prepareForOcr } from "./image";
import type { Rect, RgbaImage, TextReader } from "./types";

/** The crest has a gold wing: a good amount of orange-gold pixels means it is there. */
export function hasAscensionCrest(image: RgbaImage, crest: Rect): boolean {
  const r = clampRect(crest, image);
  let gold = 0;
  for (let y = r.y; y < r.y + r.height; y++) {
    for (let x = r.x; x < r.x + r.width; x++) {
      const p = (y * image.width + x) * 4;
      const R = image.data[p]!;
      const G = image.data[p + 1]!;
      const B = image.data[p + 2]!;
      if (R > 150 && G > 90 && B < 110 && R - B > 70) gold++;
    }
  }
  return gold > r.width * r.height * 0.06;
}

/** Reads the digit inside the crest. Returns 0 when there is no crest, null when the crest is there but unreadable. */
export async function readAscension(
  image: RgbaImage,
  crest: Rect,
  digit: Rect,
  reader: TextReader,
): Promise<number | null> {
  if (!hasAscensionCrest(image, crest)) return 0;
  // A "1" is a thin stroke and the OCR often misses it; its shape gives it away.
  if (looksLikeOne(image, digit)) return 1;
  // The digit is tiny and the engine is picky about size: try a few framings and take the first answer.
  const grow = [0, 0.2, -0.1];
  const scales = [5, 8, 3];
  for (let i = 0; i < scales.length; i++) {
    const g = grow[i]! * digit.width;
    const area = {
      x: digit.x - g / 2,
      y: digit.y - g / 2,
      width: digit.width + g,
      height: digit.height + g,
    };
    const text = await reader.read(prepareForOcr(image, area, scales[i]!), {
      whitelist: "1234",
      kind: "word",
    });
    const value = Number(text.replace(/\D/g, "").slice(0, 1));
    if (value >= 1 && value <= 4) return value;
  }
  return null;
}

/**
 * A "1" is a thin stroke: far less near-white ink than a 2, 3 or 4 in the same box
 * (about 10 to 18 pixels against 25 or more at the reference size).
 */
function looksLikeOne(image: RgbaImage, digit: Rect): boolean {
  const r = clampRect(digit, image);
  let ink = 0;
  for (let y = r.y; y < r.y + r.height; y++) {
    for (let x = r.x; x < r.x + r.width; x++) {
      const p = (y * image.width + x) * 4;
      if (Math.min(image.data[p]!, image.data[p + 1]!, image.data[p + 2]!) >= 170) ink++;
    }
  }
  const scale = (digit.width / 14) ** 2;
  return ink >= 5 * scale && ink <= 21 * scale;
}
