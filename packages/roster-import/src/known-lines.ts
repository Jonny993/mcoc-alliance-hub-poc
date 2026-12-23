import { resample } from "./image";
import type { Rect, RgbaImage } from "./types";

const WIDTH = 180;
const HEIGHT = 25;
/** Part of the line compared at a time: about one digit. */
const PATCH_WIDTH = 6;
const PATCH_HEIGHT = 8;
const PATCH_STEP = 3;
/**
 * Two lines are the same text when no patch differs by more than this (0 = equal, 1 = black against white).
 * On 246 real lines the closest two different texts ("Sig. 160" and "Sig. 180") are 0.19 apart.
 */
const SAME_TEXT = 0.1;
/**
 * A card box is a pixel or two off at times, so a line is compared at offsets of up to 2 pixels sideways and 1 up or
 * down, half a pixel at a time: the picture has two points per pixel and this many points to spare on each side.
 */
const SPARE_X = 4;
const SPARE_Y = 2;
const PICTURE_WIDTH = WIDTH * 2 + SPARE_X * 2;
const PICTURE_HEIGHT = HEIGHT * 2 + SPARE_Y * 2;
const nearestFirst = (spare: number) =>
  Array.from({ length: spare * 2 + 1 }, (_, i) => i - spare).sort(
    (a, b) => Math.abs(a) - Math.abs(b),
  );
const OFFSETS_X = nearestFirst(SPARE_X);
const OFFSETS_Y = nearestFirst(SPARE_Y);

export interface KnownLine {
  text: string;
  rank: number;
  signature: number;
}

/** The line at a fixed size and contrast, so its brightness and the size of the screenshot do not count. */
function describe(image: RgbaImage, rect: Rect): Float32Array {
  const x = rect.width / WIDTH / 2;
  const y = rect.height / HEIGHT / 2;
  const box = {
    x: rect.x - SPARE_X * x,
    y: rect.y - SPARE_Y * y,
    width: PICTURE_WIDTH * x,
    height: PICTURE_HEIGHT * y,
  };
  const { data } = resample(image, box, PICTURE_WIDTH, PICTURE_HEIGHT);
  const grey = new Float32Array(PICTURE_WIDTH * PICTURE_HEIGHT);
  const histogram = new Uint32Array(256);
  for (let i = 0; i < grey.length; i++) {
    grey[i] = 0.299 * data[i * 4]! + 0.587 * data[i * 4 + 1]! + 0.114 * data[i * 4 + 2]!;
    histogram[Math.floor(grey[i]!)]!++;
  }
  const level = (share: number) => {
    let left = grey.length * share;
    let value = 0;
    while (value < 255 && (left -= histogram[value]!) > 0) value++;
    return value;
  };
  const low = level(0.3);
  const range = Math.max(1, level(0.985) - low);
  for (let i = 0; i < grey.length; i++) {
    grey[i] = Math.min(1, Math.max(0, (grey[i]! - low) / range));
  }
  return grey;
}

/**
 * Whether every patch looks the same with `a` moved by the offset. A digit that differs shows up in its patch,
 * however long the line.
 */
function sameText(a: Float32Array, b: Float32Array, dx: number, dy: number): boolean {
  const limit = SAME_TEXT * PATCH_WIDTH * PATCH_HEIGHT;
  const start = SPARE_Y * PICTURE_WIDTH + SPARE_X;
  const move = dy * PICTURE_WIDTH + dx;
  // The right half first: the signature is there, and it is what differs most often.
  const columns = Math.floor((WIDTH - 6 - PATCH_WIDTH) / PATCH_STEP);
  for (let column = columns; column >= 0; column--) {
    for (let y = 2; y + PATCH_HEIGHT <= HEIGHT - 2; y += PATCH_STEP) {
      const x = 3 + column * PATCH_STEP;
      let sum = 0;
      for (let j = 0; j < PATCH_HEIGHT; j++) {
        const row = start + (y + j) * 2 * PICTURE_WIDTH + x * 2;
        for (let i = 0; i < PATCH_WIDTH; i++)
          sum += Math.abs(a[row + i * 2 + move]! - b[row + i * 2]!);
      }
      if (sum > limit) return false;
    }
  }
  return true;
}

/**
 * The "Rank N Sig. NNN" lines already read in this import. Most cards of a roster print the same few lines, and
 * comparing pictures is far cheaper than reading the text again: on a phone the text reader is the slow part.
 */
export class KnownLines {
  private readonly lines: { picture: Float32Array; line: KnownLine }[] = [];

  find(image: RgbaImage, rect: Rect): KnownLine | null {
    if (this.lines.length === 0) return null;
    const picture = describe(image, rect);
    for (const dy of OFFSETS_Y) {
      for (const dx of OFFSETS_X) {
        const known = this.lines.find((l) => sameText(picture, l.picture, dx, dy));
        if (known) return known.line;
      }
    }
    return null;
  }

  add(image: RgbaImage, rect: Rect, line: KnownLine) {
    this.lines.push({ picture: describe(image, rect), line });
  }
}
