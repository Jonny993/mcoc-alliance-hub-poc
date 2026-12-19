import { describe, expect, it } from "vitest";

import { detectLayout } from "./detect-layout";
import type { CardGeometry, CardLayout, RgbaImage } from "./types";

const image: RgbaImage = { width: 1, height: 1, data: new Uint8Array(4) };
const card = {} as CardGeometry;
const layout = (id: string, cards: number): CardLayout => ({
  id,
  detect: () => Array.from({ length: cards }, () => card),
});

describe("detectLayout", () => {
  it("picks the layout that finds the most cards", () => {
    const result = detectLayout(image, [layout("a", 4), layout("b", 12), layout("c", 0)]);
    expect(result?.layout.id).toBe("b");
    expect(result?.cards).toHaveLength(12);
  });

  it("prefers the first layout on a tie", () => {
    expect(detectLayout(image, [layout("a", 3), layout("b", 3)])?.layout.id).toBe("a");
  });

  it("returns null when no layout finds a card", () => {
    expect(detectLayout(image, [layout("a", 0)])).toBeNull();
  });
});
