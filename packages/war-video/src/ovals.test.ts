import { describe, expect, it } from "vitest";

import { findOvals, luminance } from "./ovals";
import { blank, drawOval } from "./test-images";

describe("findOvals", () => {
  it("finds a node oval wherever it is and reports its width", () => {
    const image = blank(300, 200);
    drawOval(image, 100, 80, 40);
    drawOval(image, 220, 150, 40);
    const ovals = findOvals(image, luminance(image));
    expect(ovals).toHaveLength(2);
    const first = ovals.find((o) => Math.abs(o.x - 100) < 3)!;
    expect(first.y).toBeCloseTo(80, -1);
    expect(first.width).toBeGreaterThan(34);
    expect(first.width).toBeLessThan(48);
  });

  it("works at another zoom", () => {
    const image = blank(200, 120);
    drawOval(image, 60, 60, 26);
    const [oval] = findOvals(image, luminance(image));
    expect(oval).toBeDefined();
    expect(oval!.width).toBeLessThan(34);
  });

  it("ignores a dark patch without a bright rim", () => {
    const image = blank(200, 120, 20);
    expect(findOvals(image, luminance(image))).toEqual([]);
  });
});
