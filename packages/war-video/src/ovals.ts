import type { RgbaImage } from "@mcoc/roster-import";

import type { Oval } from "./types";

/** Brightness (0-255) of every pixel, computed once per frame. */
export function luminance(image: RgbaImage): Float32Array {
  const out = new Float32Array(image.width * image.height);
  for (let i = 0; i < out.length; i++) {
    out[i] =
      0.299 * image.data[i * 4]! + 0.587 * image.data[i * 4 + 1]! + 0.114 * image.data[i * 4 + 2]!;
  }
  return out;
}

/** Pixels darker than this belong to the oval's fill. */
const DARK = 48;

/**
 * Finds the node number ovals: a dark pill with a thin bright rim (orange on a node still to fight,
 * grey on one that was fought) and the number inside. The oval is found as a dark blob of the right
 * shape whose outline is clearly brighter than its fill, so nothing of the game's art is stored and
 * every zoom level works. The score is the share of the outline that is bright.
 */
export function findOvals(image: RgbaImage, lum: Float32Array): Oval[] {
  const { width: w, height: h } = image;
  const dark = new Uint8Array(w * h);
  for (let i = 0; i < dark.length; i++) dark[i] = lum[i]! < DARK ? 1 : 0;
  const seen = new Uint8Array(w * h);
  const stack: number[] = [];
  const found: Oval[] = [];
  for (let start = 0; start < dark.length; start++) {
    if (!dark[start] || seen[start]) continue;
    let minX = w;
    let maxX = 0;
    let minY = h;
    let maxY = 0;
    let area = 0;
    stack.length = 0;
    stack.push(start);
    seen[start] = 1;
    while (stack.length > 0) {
      const p = stack.pop()!;
      const x = p % w;
      const y = (p - x) / w;
      area++;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      const neighbours = [
        x > 0 ? p - 1 : -1,
        x < w - 1 ? p + 1 : -1,
        y > 0 ? p - w : -1,
        y < h - 1 ? p + w : -1,
      ];
      for (const n of neighbours) {
        if (n >= 0 && dark[n] && !seen[n]) {
          seen[n] = 1;
          stack.push(n);
        }
      }
    }
    const bw = maxX - minX + 1;
    const bh = maxY - minY + 1;
    if (bw < 12 || bw > 70 || bh < 6 || bh > 34) continue;
    const ratio = bw / bh;
    if (ratio < 1.7 || ratio > 3.2) continue;
    // The number's strokes leave holes, but most of the box must be fill.
    if (area < bw * bh * 0.5) continue;
    const score = rimScore(lum, w, h, minX, minY, bw, bh);
    if (score >= MIN_SCORE) {
      found.push({ x: minX + bw / 2, y: minY + bh / 2, width: bw + 6, score });
    }
  }
  return found;
}

const MIN_SCORE = 0.7;

/** Share of the band just outside the fill that is clearly brighter than the fill. */
function rimScore(
  lum: Float32Array,
  w: number,
  h: number,
  x: number,
  y: number,
  bw: number,
  bh: number,
): number {
  let bright = 0;
  let total = 0;
  const reach = Math.max(2, Math.round(bh / 6));
  const at = (px: number, py: number) =>
    px >= 0 && py >= 0 && px < w && py < h ? lum[py * w + px]! : 0;
  // Sample the four sides, skipping the rounded corners.
  const cut = Math.round(bh * 0.5);
  for (let i = cut; i < bw - cut; i += 1) {
    for (const py of [y - reach, y + bh - 1 + reach]) {
      total++;
      if (at(x + i, py) > 80) bright++;
    }
  }
  for (let j = Math.round(bh * 0.3); j < bh - Math.round(bh * 0.3); j += 1) {
    for (const px of [x - reach, x + bw - 1 + reach]) {
      total++;
      if (at(px, y + j) > 80) bright++;
    }
  }
  return total === 0 ? 0 : bright / total;
}
