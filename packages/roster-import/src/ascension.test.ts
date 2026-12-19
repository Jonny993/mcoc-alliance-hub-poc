import { describe, expect, it } from "vitest";

import { hasAscensionCrest, readAscension } from "./ascension";
import type { RgbaImage, TextReader } from "./types";

function image(gold: boolean): RgbaImage {
  const width = 100;
  const height = 100;
  const data = new Uint8Array(width * height * 4);
  for (let i = 0; i < data.length; i += 4) {
    data[i] = 25;
    data[i + 1] = 25;
    data[i + 2] = 30;
    data[i + 3] = 255;
  }
  if (gold) {
    for (let y = 30; y < 70; y++) {
      for (let x = 30; x < 70; x++) {
        const p = (y * width + x) * 4;
        data[p] = 220;
        data[p + 1] = 170;
        data[p + 2] = 60;
      }
    }
  }
  return { width, height, data };
}

const crest = { x: 20, y: 20, width: 60, height: 60 };
const digit = { x: 40, y: 40, width: 20, height: 20 };

function reader(answers: string[]): TextReader & { calls: number } {
  const state = { calls: 0 };
  return {
    get calls() {
      return state.calls;
    },
    async read() {
      return answers[state.calls++] ?? "";
    },
  };
}

describe("hasAscensionCrest", () => {
  it("sees the gold wings", () => {
    expect(hasAscensionCrest(image(true), crest)).toBe(true);
    expect(hasAscensionCrest(image(false), crest)).toBe(false);
  });
});

describe("readAscension", () => {
  it("is 0 without a badge, and never asks the OCR", async () => {
    const r = reader(["3"]);
    expect(await readAscension(image(false), crest, digit, r)).toBe(0);
    expect(r.calls).toBe(0);
  });

  it("reads the digit on the badge", async () => {
    expect(await readAscension(image(true), crest, digit, reader(["2"]))).toBe(2);
  });

  it("tries another setting when the first one reads nothing", async () => {
    const r = reader(["", "", "1"]);
    expect(await readAscension(image(true), crest, digit, r)).toBe(1);
    expect(r.calls).toBe(3);
  });

  it("ignores digits that are not a possible level", async () => {
    expect(await readAscension(image(true), crest, digit, reader(["7", "0", "9"]))).toBeNull();
  });

  it("gives null when a badge is there but no digit can be read", async () => {
    expect(await readAscension(image(true), crest, digit, reader([]))).toBeNull();
  });
});
