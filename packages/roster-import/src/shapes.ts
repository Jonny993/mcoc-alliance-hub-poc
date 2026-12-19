export interface Component {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  /** Number of pixels. */
  area: number;
  /** Centre of mass. */
  cx: number;
  cy: number;
}

/** Keeps a pixel only if the whole (2r+1) x (2r+1) square around it is set. Thin strokes (text) vanish, solid blobs (stars) stay. */
export function erode(mask: Uint8Array, width: number, height: number, r: number): Uint8Array {
  const horizontal = new Uint8Array(width * height);
  const sums = new Int32Array(Math.max(width, height) + 1);
  for (let y = 0; y < height; y++) {
    const row = y * width;
    for (let x = 0; x < width; x++) sums[x + 1] = sums[x]! + mask[row + x]!;
    for (let x = r; x < width - r; x++) {
      horizontal[row + x] = sums[x + r + 1]! - sums[x - r]! === 2 * r + 1 ? 1 : 0;
    }
  }
  const out = new Uint8Array(width * height);
  for (let x = 0; x < width; x++) {
    for (let y = 0; y < height; y++) sums[y + 1] = sums[y]! + horizontal[y * width + x]!;
    for (let y = r; y < height - r; y++) {
      out[y * width + x] = sums[y + r + 1]! - sums[y - r]! === 2 * r + 1 ? 1 : 0;
    }
  }
  return out;
}

/** 4-connected components of a binary mask. */
export function components(mask: Uint8Array, width: number, height: number): Component[] {
  const seen = new Uint8Array(width * height);
  const found: Component[] = [];
  const stack: number[] = [];
  for (let start = 0; start < mask.length; start++) {
    if (!mask[start] || seen[start]) continue;
    seen[start] = 1;
    stack.push(start);
    const startX = start % width;
    const startY = (start - startX) / width;
    const c: Component = { x0: startX, y0: startY, x1: startX, y1: startY, area: 0, cx: 0, cy: 0 };
    while (stack.length > 0) {
      const p = stack.pop()!;
      const x = p % width;
      const y = (p - x) / width;
      c.area++;
      c.cx += x;
      c.cy += y;
      if (x < c.x0) c.x0 = x;
      if (x > c.x1) c.x1 = x;
      if (y < c.y0) c.y0 = y;
      if (y > c.y1) c.y1 = y;
      const neighbours = [
        x > 0 ? p - 1 : -1,
        x < width - 1 ? p + 1 : -1,
        y > 0 ? p - width : -1,
        y < height - 1 ? p + width : -1,
      ];
      for (const n of neighbours) {
        if (n >= 0 && mask[n] && !seen[n]) {
          seen[n] = 1;
          stack.push(n);
        }
      }
    }
    c.cx /= c.area;
    c.cy /= c.area;
    found.push(c);
  }
  return found;
}

export function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] ?? 0;
}
