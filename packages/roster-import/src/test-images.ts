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

/** Digits drawn with straight bars, like a clock: top, left up, right up, middle, left down, right down, bottom. */
const BARS: Record<string, string> = {
  "1": "0010010",
  "5": "1101011",
  "6": "1101111",
  "8": "1111111",
};
const WHITE: [number, number, number] = [250, 250, 250];

export function drawNumber(image: RgbaImage, x: number, text: string, top = 0): void {
  for (const [i, digit] of [...text].entries()) {
    const left = x + Math.round(i * 13.5);
    const bars = BARS[digit]!;
    const across = (y: number) => fillRect(image, left, top + y, 11, 2, WHITE);
    const down = (dx: number, y: number) => fillRect(image, left + dx, top + y, 2, 8, WHITE);
    if (bars[0] === "1") across(4);
    if (bars[1] === "1") down(0, 4);
    if (bars[2] === "1") down(digit === "1" ? 5 : 9, 4);
    if (bars[3] === "1") across(10);
    if (bars[4] === "1") down(0, 11);
    if (bars[5] === "1") down(digit === "1" ? 5 : 9, 11);
    if (bars[6] === "1") across(17);
    // The ends of the open strokes.
    if (digit === "5") fillRect(image, left, top + 15, 2, 4, WHITE);
    if (digit === "6") fillRect(image, left + 9, top + 4, 2, 4, WHITE);
    // Round corners, as in the game.
    if (digit !== "1") {
      for (const dx of [0, 9]) {
        for (const y of [4, 17]) fillRect(image, left + dx, top + y, 2, 2, [130, 130, 130]);
      }
    }
  }
}
