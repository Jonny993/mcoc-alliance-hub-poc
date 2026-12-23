import { readCrestDigit } from "./digits";
import { clampRect, prepareForOcr, resample } from "./image";
import type { Rect, RgbaImage, TextReader } from "./types";

/**
 * Share of golden pixels that means a crest is there. On real screenshots a card without a crest has none at all, and
 * one with a crest has 9% (small, washed-out screenshot) to 20%.
 */
const MIN_GOLD = 0.04;

/** The digit takes 14 pixels on the reference screenshots (2556x1179). */
const MIN_DIGIT_WIDTH = 11;

/** On real screenshots a "1" is up to 4.0 wide (3.7 or less in most cases) and a "3" 4.2 or more: see `inkWidth`. */
const MAX_ONE_WIDTH = 3.85;

/** The crest has gold wings: orange-gold pixels mean it is there. */
export function hasAscensionCrest(image: RgbaImage, crest: Rect): boolean {
  const r = clampRect(crest, image);
  let gold = 0;
  for (let y = r.y; y < r.y + r.height; y++) {
    for (let x = r.x; x < r.x + r.width; x++) {
      const p = (y * image.width + x) * 4;
      const R = image.data[p]!;
      const G = image.data[p + 1]!;
      const B = image.data[p + 2]!;
      if (R > 110 && G > B && R - B > 50) gold++;
    }
  }
  return gold > r.width * r.height * MIN_GOLD;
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
  const one = isOne(image, digit);
  if (one === true) return 1;
  // On a small screenshot a 2, a 3 and a 4 look the same: better no answer than a wrong one.
  if (digit.width < MIN_DIGIT_WIDTH) return null;
  if (one === false) {
    const shape = readCrestDigit(image, digit, "234");
    if (shape) return shape;
  }
  // The digit is tiny and the engine is picky about size: try a few framings and take the first answer.
  const grow = [0, 0.2, -0.1, 0.1, 0.1];
  const scales = [5, 8, 3, 6, 4];
  for (let i = 0; i < scales.length; i++) {
    const g = grow[i]! * digit.width;
    const area = {
      x: digit.x - g / 2,
      y: digit.y - g / 2,
      width: digit.width + g,
      height: digit.height + g,
    };
    const text = await reader.read(prepareForOcr(image, area, scales[i]!), {
      whitelist: one === false ? "234" : "1234",
      kind: "word",
    });
    const value = Number(text.replace(/\D/g, "").slice(0, 1));
    if (value >= 1 && value <= 4) return value;
  }
  return null;
}

const lightness = (image: RgbaImage, x: number, y: number) => {
  const p = (y * image.width + x) * 4;
  return Math.min(image.data[p]!, image.data[p + 1]!, image.data[p + 2]!);
};

/**
 * Whether the digit is a "1", or null when it cannot be told: how far its white ink spreads to the sides, in the middle
 * of the box. On real screenshots a "1" spreads 0.3 to 0.6 (up to 1 on a small one) and a "2" 1.1 or more.
 */
function isOne(image: RgbaImage, digit: Rect): boolean | null {
  const width = 14;
  const height = 17;
  const box = resample(image, digit, width, height);
  const light = Array.from({ length: width * height }, (_, i) =>
    lightness(box, i % width, Math.floor(i / width)),
  );
  const sorted = [...light].sort((a, b) => a - b);
  const dark = sorted[Math.floor(light.length * 0.33)]!;
  const bright = sorted[light.length - 4]!;
  if (bright - dark < 40) return null;
  let ink = 0;
  let centre = 0;
  let squares = 0;
  // The frame of the crest touches the sides of the box.
  for (let y = 4; y <= 12; y++) {
    for (let x = 3; x <= 10; x++) {
      const weight = Math.max(0, (light[y * width + x]! - dark) / (bright - dark) - 0.4);
      ink += weight;
      centre += weight * x;
      squares += weight * x * x;
    }
  }
  if (ink === 0) return null;
  const spread = Math.sqrt(Math.max(0, squares / ink - (centre / ink) ** 2));
  if (spread < 1) return inkWidth(image, digit) < MAX_ONE_WIDTH ? true : null;
  return spread > 1.1 ? false : null;
}

/**
 * Width of the digit where its columns are at least half as bright as the brightest one, on a box 14 wide. On a small
 * screenshot the ink of a "3" is as gathered as that of a "1", but the "3" stays wider.
 */
function inkWidth(image: RgbaImage, digit: Rect): number {
  const width = 28;
  const height = 34;
  const box = resample(image, digit, width, height);
  const columns: number[] = [];
  for (let x = 3; x < width - 3; x++) {
    let sum = 0;
    for (let y = 8; y < 26; y++) sum += lightness(box, x, y);
    columns.push(sum);
  }
  const peak = Math.max(...columns);
  const dark = [...columns].sort((a, b) => a - b)[4]!;
  const half = (peak + dark) / 2;
  /** Distance from the brightest column to where the ink is half as bright, going one way. */
  const reach = (step: 1 | -1) => {
    const start = columns.indexOf(peak);
    let x = start;
    while (columns[x + step] !== undefined && columns[x + step]! > half) x += step;
    const next = columns[x + step];
    const rest = next === undefined ? 0 : (columns[x]! - half) / (columns[x]! - next);
    return Math.abs(x - start) + rest;
  };
  return (reach(1) + reach(-1)) / 2;
}
