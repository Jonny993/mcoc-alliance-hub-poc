import type { RgbaImage } from "./types";

/** Synthetic images for tests: no game art, only flat shapes and gradients. */
export function solid(
  width: number,
  height: number,
  [r, g, b]: [number, number, number],
): RgbaImage {
  const data = new Uint8Array(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    data[i * 4] = r;
    data[i * 4 + 1] = g;
    data[i * 4 + 2] = b;
    data[i * 4 + 3] = 255;
  }
  return { width, height, data };
}

export function fillRect(
  image: RgbaImage,
  x: number,
  y: number,
  w: number,
  h: number,
  [r, g, b]: [number, number, number],
): void {
  for (let j = y; j < y + h; j++) {
    for (let i = x; i < x + w; i++) {
      const p = (j * image.width + i) * 4;
      image.data[p] = r;
      image.data[p + 1] = g;
      image.data[p + 2] = b;
    }
  }
}

/** A deterministic pseudo-random "portrait": smooth colour blobs, different for every seed. */
export function fakePortrait(seed: number, size = 128): RgbaImage {
  const image = solid(size, size, [0, 0, 0]);
  let s = seed * 9301 + 49297;
  const rand = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
  for (let n = 0; n < 12; n++) {
    const cx = rand() * size;
    const cy = rand() * size;
    const radius = 8 + rand() * 30;
    const colour: [number, number, number] = [rand() * 255, rand() * 255, rand() * 255];
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        if ((x - cx) ** 2 + (y - cy) ** 2 < radius ** 2) {
          const p = (y * size + x) * 4;
          image.data[p] = colour[0];
          image.data[p + 1] = colour[1];
          image.data[p + 2] = colour[2];
        }
      }
    }
  }
  return image;
}
