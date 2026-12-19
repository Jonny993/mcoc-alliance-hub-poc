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

/** Bilinear resample of `rect` (may be fractional) to `outWidth` x `outHeight`. Alpha is flattened onto `background`. */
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
  for (let j = 0; j < outHeight; j++) {
    for (let i = 0; i < outWidth; i++) {
      const fx = rect.x + ((i + 0.5) * rect.width) / outWidth - 0.5;
      const fy = rect.y + ((j + 0.5) * rect.height) / outHeight - 0.5;
      const acc = [0, 0, 0];
      let count = 0;
      for (let oy = 0; oy < step; oy++) {
        for (let ox = 0; ox < step; ox++) {
          const sx = fx + (ox - (step - 1) / 2);
          const sy = fy + (oy - (step - 1) / 2);
          const x0 = Math.max(0, Math.min(width - 2, Math.floor(sx)));
          const y0 = Math.max(0, Math.min(height - 2, Math.floor(sy)));
          const ax = Math.min(1, Math.max(0, sx - x0));
          const ay = Math.min(1, Math.max(0, sy - y0));
          for (let c = 0; c < 3; c++) {
            const at = (xx: number, yy: number) => {
              const p = (yy * width + xx) * 4;
              const a = data[p + 3]! / 255;
              return data[p + c]! * a + background * (1 - a);
            };
            acc[c]! +=
              at(x0, y0) * (1 - ax) * (1 - ay) +
              at(x0 + 1, y0) * ax * (1 - ay) +
              at(x0, y0 + 1) * (1 - ax) * ay +
              at(x0 + 1, y0 + 1) * ax * ay;
          }
          count++;
        }
      }
      const o = (j * outWidth + i) * 4;
      out[o] = acc[0]! / count;
      out[o + 1] = acc[1]! / count;
      out[o + 2] = acc[2]! / count;
      out[o + 3] = 255;
    }
  }
  return { width: outWidth, height: outHeight, data: out };
}

/**
 * Grey, contrast-stretched, scaled-up copy of a region with a margin around it:
 * the shape OCR likes best. The margin matters: without it the engine drops
 * glyphs that touch the border.
 */
export function prepareForOcr(image: RgbaImage, rect: Rect, scale: number, margin = 10): RgbaImage {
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
  for (let i = 3; i < out.length; i += 4) out[i] = 255;
  for (let y = 0; y < inner.height; y++) {
    for (let x = 0; x < inner.width; x++) {
      const v = ((grey[y * inner.width + x]! - lo) / range) * 255;
      const o = ((y + margin) * width + x + margin) * 4;
      out[o] = out[o + 1] = out[o + 2] = v;
    }
  }
  return { width, height, data: out };
}
