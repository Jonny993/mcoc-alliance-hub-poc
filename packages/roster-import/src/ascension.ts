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
/**
 * In a cut-down picture a digit this wide is already sharp enough to compare shapes. A whole screen
 * enlarged to that size is not: its digit is still told by where its ink lies.
 */
const MIN_SHARP_DIGIT_WIDTH = 10;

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

/** On a small screenshot the digit is a handful of pixels. A "3" read there is likely, but it could be a "4". */
export function isSmallDigit(digit: Rect): boolean {
  return digit.width < MIN_DIGIT_WIDTH;
}

/** Reads the digit inside the crest. Returns 0 when there is no crest, null when the crest is there but unreadable. */
export async function readAscension(
  image: RgbaImage,
  crest: Rect,
  digit: Rect,
  reader: TextReader,
  { sharp = false }: { sharp?: boolean | undefined } = {},
): Promise<number | null> {
  if (!hasAscensionCrest(image, crest)) return 0;
  if (digit.width < (sharp ? MIN_SHARP_DIGIT_WIDTH : MIN_DIGIT_WIDTH))
    return readSmallDigit(image, digit);
  // A "1" is a thin stroke and the OCR often misses it; its shape gives it away.
  const one = isOne(image, digit);
  if (one === true) return 1;
  if (one === false) {
    const shape = readCrestDigit(image, digit, "234");
    if (shape) return shape;
  }
  // Too wide for a "1", even when its spread does not say so: a "3" must not end up as a "1".
  const notOne = one === false || inkWidth(image, digit) >= MAX_ONE_WIDTH;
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
      whitelist: notOne ? "234" : "1234",
      kind: "word",
    });
    const value = Number(text.replace(/\D/g, "").slice(0, 1));
    if (value >= (notOne ? 2 : 1) && value <= 4) return value;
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

/**
 * A digit of 6 to 10 pixels is too blurred to compare shapes, but where its ink lies still tells it: a "2" goes from top
 * right to bottom left, a "1" is narrow, a "3" is wide and upright. Measured on about 120 crests of real screenshots.
 */
function readSmallDigit(image: RgbaImage, digit: Rect): number | null {
  // Twice the size of the reference screenshots, with a little room around the digit.
  const width = 36;
  const height = 42;
  const box = resample(
    image,
    {
      x: digit.x - digit.width / 7,
      y: digit.y - (digit.height * 2) / 17,
      width: (digit.width * 9) / 7,
      height: (digit.height * 21) / 17,
    },
    width,
    height,
  );
  // Inside the frame of the crest.
  const columns = Array.from({ length: 20 }, (_, i) => i + 9);
  const rows = Array.from({ length: 20 }, (_, i) => i + 12);
  const sorted = rows
    .flatMap((y) => columns.map((x) => lightness(box, x, y)))
    .sort((a, b) => a - b);
  const dark = sorted[Math.floor(sorted.length / 4)]!;
  const bright = sorted[sorted.length - 12]!;
  if (bright - dark < 40) return null;
  const ink = (x: number, y: number) =>
    Math.max(0, (lightness(box, x, y) - dark) / (bright - dark));
  /** Horizontal and vertical centre of the strong ink in some rows. */
  const centre = (from: number, to: number) => {
    let sum = 0;
    let sumX = 0;
    let sumY = 0;
    for (const y of rows) {
      if (y < from || y > to) continue;
      for (const x of columns) {
        const weight = Math.max(0, ink(x, y) - 0.4);
        sum += weight;
        sumX += weight * x;
        sumY += weight * y;
      }
    }
    return sum > 0 ? { x: sumX / sum, y: sumY / sum } : null;
  };
  const middle = centre(0, height)?.y;
  if (middle === undefined) return null;
  const y = Math.round(middle);
  const upper = centre(y - 7, y - 1);
  const lower = centre(y + 1, y + 7);
  if (!upper || !lower) return null;
  const lean = lower.x - upper.x;

  const profile = columns.map((x) =>
    rows.filter((row) => Math.abs(row - middle) <= 6).reduce((sum, row) => sum + ink(x, row), 0),
  );
  const peak = Math.max(...profile);
  const at = profile.indexOf(peak);
  const spread = profile.filter((_, i) => Math.abs(i - at) <= 9).reduce((a, b) => a + b, 0) / peak;

  if (lean < -1.8) return spread > 9.5 ? 2 : null;
  if (lean < -1.2) return null;
  if (spread < 7.2) return isOne(image, digit) ? 1 : null;
  return spread > 7.75 ? 3 : null;
}
