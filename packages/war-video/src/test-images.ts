import type { RgbaImage } from "@mcoc/roster-import";

/** A flat RGBA image, for tests. */
export function blank(width: number, height: number, grey = 120): RgbaImage {
  const data = new Uint8Array(width * height * 4);
  for (let i = 0; i < data.length; i += 4) {
    data[i] = data[i + 1] = data[i + 2] = grey;
    data[i + 3] = 255;
  }
  return { width, height, data };
}

export function fill(
  image: RgbaImage,
  x: number,
  y: number,
  width: number,
  height: number,
  rgb: readonly [number, number, number],
): void {
  for (let j = Math.max(0, y); j < Math.min(image.height, y + height); j++) {
    for (let i = Math.max(0, x); i < Math.min(image.width, x + width); i++) {
      const o = (j * image.width + i) * 4;
      image.data[o] = rgb[0];
      image.data[o + 1] = rgb[1];
      image.data[o + 2] = rgb[2];
    }
  }
}

/** A node number oval as the game draws it: a dark pill with a thin bright rim and a light mark for the number. */
export function drawOval(image: RgbaImage, cx: number, cy: number, width: number): void {
  const height = Math.round(width * 0.5);
  const x = Math.round(cx - width / 2);
  const y = Math.round(cy - height / 2);
  fill(image, x, y, width, height, [230, 140, 40]);
  fill(image, x + 3, y + 3, width - 6, height - 6, [5, 5, 5]);
  const mark = Math.max(2, Math.round(height * 0.4));
  fill(image, cx - 4, cy - Math.floor(mark / 2), 2, mark, [200, 200, 200]);
  fill(image, cx + 1, cy - Math.floor(mark / 2), 2, mark, [200, 200, 200]);
}
