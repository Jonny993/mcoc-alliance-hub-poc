import { describe, expect, it } from "vitest";

import { classicMap, exportLayout } from "./layout";

describe("classic map", () => {
  it("has every node from 1 to 50 exactly once", () => {
    const all = [
      ...classicMap.boss,
      ...classicMap.diamonds.flat(),
      ...Object.values(classicMap.islands).flat(),
      ...classicMap.step2.top,
      ...classicMap.step2.bottom,
      ...classicMap.step1.top,
      ...classicMap.step1.bottom,
    ].sort((a, b) => a - b);
    expect(all).toEqual(Array.from({ length: 50 }, (_, i) => i + 1));
  });

  it("places the 50 nodes of the export inside the image without overlaps", () => {
    const { nodes, width, height, radius } = exportLayout();
    expect(nodes).toHaveLength(50);
    for (const { x, y } of nodes) {
      expect(x - radius).toBeGreaterThanOrEqual(0);
      expect(x + radius).toBeLessThanOrEqual(width);
      expect(y - radius).toBeGreaterThanOrEqual(0);
      expect(y + radius).toBeLessThanOrEqual(height);
    }
    for (const [i, a] of nodes.entries()) {
      for (const b of nodes.slice(i + 1)) {
        expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(radius * 2);
      }
    }
  });

  it("splits each step into groups of three paths with two bars", () => {
    const { dividers, sections, width } = exportLayout();
    expect(dividers).toHaveLength(4);
    expect(dividers.map((d) => d.x)).toEqual([
      width / 3,
      (width / 3) * 2,
      width / 3,
      (width / 3) * 2,
    ]);
    const steps = sections.filter((s) => s.section === "step2" || s.section === "step1");
    for (const d of dividers) {
      expect(steps.some((s) => d.top >= s.y && d.bottom <= s.y + s.height)).toBe(true);
    }
  });
});
