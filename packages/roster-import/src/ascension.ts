import { clampRect, prepareForOcr } from "./image";
import { components } from "./shapes";
import type { Rect, RgbaImage, TextReader } from "./types";

/**
 * Share of orange-gold pixels that means a crest is there. On real screenshots a card without a crest has none
 * at all, and one with a crest has 2% (small screenshot) to 17%.
 */
const MIN_GOLD = 0.01;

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
      if (R > 150 && G > 90 && B < 110 && R - B > 70) gold++;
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
 * Whether the digit is a "1", or null when it cannot be told. The proportions of its shape say so whatever the
 * brightness of the screenshot: a "1" is 0.3 to 0.5 times as wide as it is tall, any other digit 0.7 or more.
 */
function isOne(image: RgbaImage, digit: Rect): boolean | null {
  const r = clampRect(digit, image);
  const mask = new Uint8Array(r.width * r.height);
  for (let y = 0; y < r.height; y++) {
    for (let x = 0; x < r.width; x++) {
      if (lightness(image, r.x + x, r.y + y) >= 130) mask[y * r.width + x] = 1;
    }
  }
  // The digit is the biggest tall shape in the middle; the frame of the crest only touches the sides.
  const shape = components(mask, r.width, r.height)
    .filter(
      (c) => c.y1 - c.y0 + 1 >= r.height * 0.4 && c.x1 >= r.width * 0.3 && c.x0 <= r.width * 0.7,
    )
    .sort((a, b) => b.area - a.area)[0];
  if (shape) return (shape.x1 - shape.x0 + 1) / (shape.y1 - shape.y0 + 1) < 0.6;
  // Broken into pieces on a smaller screenshot: a "1" has far less ink. Below 8 pixels not even that is certain.
  if (digit.width < 8) return null;
  let ink = 0;
  for (let y = r.y; y < r.y + r.height; y++) {
    for (let x = r.x; x < r.x + r.width; x++) if (lightness(image, x, y) >= 170) ink++;
  }
  const scale = (digit.width / 14) ** 2;
  return ink >= 5 * scale && ink <= 21 * scale ? true : null;
}
