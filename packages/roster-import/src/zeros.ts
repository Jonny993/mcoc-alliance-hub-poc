import { clampRect } from "./image";
import { components } from "./shapes";
import type { Rect, RgbaImage } from "./types";

/**
 * The game's font draws a zero with a slash, and the OCR keeps taking it for an
 * 8, a 9 or a 4. A slashed zero has a telling shape: the slash cuts the inside of
 * the ring into two holes lying along a diagonal, where an 8 has two holes stacked
 * one above the other. This reads the shapes of the signature digits and says which
 * of them are zeros.
 */

const LIGHT = 130;

interface Glyph {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

/** Light glyphs of the signature number, left to right. `rankLine` is the box of the whole "Rank N Sig. NNN" line. */
function signatureGlyphs(
  image: RgbaImage,
  rankLine: Rect,
): { glyphs: Glyph[]; mask: Uint8Array; width: number; height: number } {
  const r = clampRect(rankLine, image);
  const mask = new Uint8Array(r.width * r.height);
  for (let y = 0; y < r.height; y++) {
    for (let x = 0; x < r.width; x++) {
      const p = ((r.y + y) * image.width + r.x + x) * 4;
      const lum = 0.299 * image.data[p]! + 0.587 * image.data[p + 1]! + 0.114 * image.data[p + 2]!;
      mask[y * r.width + x] = lum > LIGHT ? 1 : 0;
    }
  }
  const k = r.width / 178;
  const all = components(mask, r.width, r.height).filter(
    (c) =>
      c.area > 6 * k * k &&
      c.x0 >= 112 * k &&
      c.x1 <= 165 * k &&
      c.y1 - c.y0 >= 10 * k &&
      c.y1 - c.y0 <= 18 * k,
  );
  all.sort((a, b) => a.x0 - b.x0);
  const glyphs: Glyph[] = [];
  const typical = 11 * k;
  for (const c of all) {
    const w = c.x1 - c.x0 + 1;
    // Two digits that touch come out as one wide blob: cut it in equal parts.
    const parts = Math.max(1, Math.round(w / (typical * 1.15)));
    for (let i = 0; i < parts; i++) {
      glyphs.push({
        x0: c.x0 + Math.round((w * i) / parts),
        x1: c.x0 + Math.round((w * (i + 1)) / parts) - 1,
        y0: c.y0,
        y1: c.y1,
      });
    }
  }
  return { glyphs, mask, width: r.width, height: r.height };
}

/** True when the glyph box holds two separate holes arranged along a diagonal. */
function isSlashedZero(mask: Uint8Array, width: number, g: Glyph): boolean {
  const w = g.x1 - g.x0 + 1;
  const h = g.y1 - g.y0 + 1;
  // Pad by one pixel so the outside is one connected region.
  const pw = w + 2;
  const ph = h + 2;
  const inverted = new Uint8Array(pw * ph);
  for (let y = 0; y < ph; y++) {
    for (let x = 0; x < pw; x++) {
      const sx = g.x0 + x - 1;
      const sy = g.y0 + y - 1;
      const ink = x > 0 && y > 0 && x <= w && y <= h && mask[sy * width + sx] === 1;
      inverted[y * pw + x] = ink ? 0 : 1;
    }
  }
  const regions = components(inverted, pw, ph);
  const holes = regions.filter(
    (c) => !(c.x0 === 0 || c.y0 === 0 || c.x1 === pw - 1 || c.y1 === ph - 1) && c.area >= 2,
  );
  if (holes.length !== 2) return false;
  const [a, b] = holes as [(typeof holes)[number], (typeof holes)[number]];
  const dx = Math.abs(a.cx - b.cx);
  const dy = Math.abs(a.cy - b.cy);
  // Diagonal: they differ in both directions. An 8 has dx close to 0.
  return dx >= w * 0.12 && dy >= h * 0.2;
}

/**
 * Replaces the digits the OCR got wrong for zeros. Works only when the number of
 * glyphs found matches the number of digits read, otherwise the text is returned as it is.
 */
export function fixSlashedZeros(image: RgbaImage, rankLine: Rect, signature: string): string {
  const { glyphs, mask, width } = signatureGlyphs(image, rankLine);
  if (glyphs.length !== signature.length) return signature;
  return [...signature]
    .map((digit, i) => (isSlashedZero(mask, width, glyphs[i]!) ? "0" : digit))
    .join("");
}
