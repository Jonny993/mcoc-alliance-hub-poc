import type { Rect, RgbaImage } from "./types";

export function pixel(image: RgbaImage, x: number, y: number): [number, number, number] {
  const i = (y * image.width + x) * 4;
  return [image.data[i]!, image.data[i + 1]!, image.data[i + 2]!];
}

export function clampRect(rect: Rect, image: { width: number; height: number }): Rect {
  const x = Math.max(0, Math.round(rect.x));
  const y = Math.max(0, Math.round(rect.y));
  const right = Math.min(image.width, Math.round(rect.x + rect.width));
  const bottom = Math.min(image.height, Math.round(rect.y + rect.height));
  return { x, y, width: Math.max(0, right - x), height: Math.max(0, bottom - y) };
}

/**
 * Bilinear resample of `rect` (may be fractional) to `outWidth` x `outHeight`. Alpha is flattened onto `background`.
 * It runs millions of times while the portrait index is built, so the loops do no more than they must: the source
 * columns and their weights are worked out once, and nothing is allocated per pixel.
 */
export function resample(
  image: RgbaImage,
  rect: Rect,
  outWidth: number,
  outHeight: number,
  background = 90,
): RgbaImage {
  const out = new Uint8Array(outWidth * outHeight * 4);
  const { width, height, data } = image;
  // When shrinking a lot, average first so thin features do not alias away.
  const step = Math.max(
    1,
    Math.floor(Math.min(rect.width / outWidth, rect.height / outHeight) / 2),
  );
  const count = step * step;
  const columns = new Int32Array(outWidth * step);
  const columnWeights = new Float64Array(outWidth * step);
  for (let i = 0; i < outWidth; i++) {
    const fx = rect.x + ((i + 0.5) * rect.width) / outWidth - 0.5;
    for (let ox = 0; ox < step; ox++) {
      const sx = fx + (ox - (step - 1) / 2);
      const x0 = Math.max(0, Math.min(width - 2, Math.floor(sx)));
      columns[i * step + ox] = x0;
      columnWeights[i * step + ox] = Math.min(1, Math.max(0, sx - x0));
    }
  }
  for (let j = 0; j < outHeight; j++) {
    const fy = rect.y + ((j + 0.5) * rect.height) / outHeight - 0.5;
    for (let i = 0; i < outWidth; i++) {
      let red = 0;
      let green = 0;
      let blue = 0;
      for (let oy = 0; oy < step; oy++) {
        const sy = fy + (oy - (step - 1) / 2);
        const y0 = Math.max(0, Math.min(height - 2, Math.floor(sy)));
        const ay = Math.min(1, Math.max(0, sy - y0));
        for (let ox = 0; ox < step; ox++) {
          const x0 = columns[i * step + ox]!;
          const ax = columnWeights[i * step + ox]!;
          // The four source pixels around the point: a b above, c d below.
          const a = (y0 * width + x0) * 4;
          const b = a + 4;
          const c = a + width * 4;
          const d = c + 4;
          const wa = (1 - ax) * (1 - ay);
          const wb = ax * (1 - ay);
          const wc = (1 - ax) * ay;
          const wd = ax * ay;
          // Screenshots and most portraits are opaque: only a see-through pixel needs the background.
          if ((data[a + 3]! & data[b + 3]! & data[c + 3]! & data[d + 3]!) === 255) {
            red += data[a]! * wa + data[b]! * wb + data[c]! * wc + data[d]! * wd;
            green += data[a + 1]! * wa + data[b + 1]! * wb + data[c + 1]! * wc + data[d + 1]! * wd;
            blue += data[a + 2]! * wa + data[b + 2]! * wb + data[c + 2]! * wc + data[d + 2]! * wd;
          } else {
            const la = (wa * data[a + 3]!) / 255;
            const lb = (wb * data[b + 3]!) / 255;
            const lc = (wc * data[c + 3]!) / 255;
            const ld = (wd * data[d + 3]!) / 255;
            const rest = background * (1 - la - lb - lc - ld);
            red += data[a]! * la + data[b]! * lb + data[c]! * lc + data[d]! * ld + rest;
            green += data[a + 1]! * la + data[b + 1]! * lb + data[c + 1]! * lc + data[d + 1]! * ld;
            green += rest;
            blue += data[a + 2]! * la + data[b + 2]! * lb + data[c + 2]! * lc + data[d + 2]! * ld;
            blue += rest;
          }
        }
      }
      const o = (j * outWidth + i) * 4;
      out[o] = red / count;
      out[o + 1] = green / count;
      out[o + 2] = blue / count;
      out[o + 3] = 255;
    }
  }
  return { width: outWidth, height: outHeight, data: out };
}

/**
 * Grey, contrast-stretched, scaled-up copy of a region with a margin around it:
 * the shape OCR likes best. The margin matters: without it the engine drops
 * glyphs that touch the border.
 * `invert` turns the game's light text dark. The engine reads light text twice (as it is, then inverted), so dark
 * text takes a third less time.
 */
export function prepareForOcr(
  image: RgbaImage,
  rect: Rect,
  scale: number,
  { margin = 10, invert = false }: { margin?: number; invert?: boolean } = {},
): RgbaImage {
  const r = clampRect(rect, image);
  const inner = resample(image, r, Math.round(r.width * scale), Math.round(r.height * scale));
  const grey = new Float64Array(inner.width * inner.height);
  let lo = 255;
  let hi = 0;
  for (let i = 0; i < grey.length; i++) {
    const v =
      0.299 * inner.data[i * 4]! + 0.587 * inner.data[i * 4 + 1]! + 0.114 * inner.data[i * 4 + 2]!;
    grey[i] = v;
    if (v < lo) lo = v;
    if (v > hi) hi = v;
  }
  const range = Math.max(1, hi - lo);
  const width = inner.width + margin * 2;
  const height = inner.height + margin * 2;
  const out = new Uint8Array(width * height * 4);
  if (invert) out.fill(255);
  else for (let i = 3; i < out.length; i += 4) out[i] = 255;
  for (let y = 0; y < inner.height; y++) {
    for (let x = 0; x < inner.width; x++) {
      const v = ((grey[y * inner.width + x]! - lo) / range) * 255;
      const o = ((y + margin) * width + x + margin) * 4;
      out[o] = out[o + 1] = out[o + 2] = invert ? 255 - v : v;
    }
  }
  return { width, height, data: out };
}
