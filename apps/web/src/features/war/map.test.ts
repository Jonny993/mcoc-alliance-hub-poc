import { describe, expect, it } from "vitest";

import { allNodes, classicMap, isNode, pathLabel, pathOf, sectionOf } from "./map";

describe("classic map", () => {
  it("places each of the 50 nodes exactly once", () => {
    const placed = [
      ...classicMap.boss,
      ...classicMap.diamonds.flat(),
      ...classicMap.islands.centre,
      ...classicMap.islands.left,
      ...classicMap.islands.right,
      ...classicMap.step2.top,
      ...classicMap.step2.bottom,
      ...classicMap.step1.top,
      ...classicMap.step1.bottom,
    ];
    expect([...placed].sort((a, b) => a - b)).toEqual(allNodes);
  });

  it("matches the reference layout", () => {
    expect(classicMap.step1.top[0]).toBe(10);
    expect(classicMap.step1.bottom[8]).toBe(9);
    expect(classicMap.step2.top).toEqual([28, 29, 30, 31, 32, 33, 34, 35, 36]);
    expect(classicMap.diamonds).toEqual([
      [48, 49],
      [46, 47],
    ]);
  });

  it("knows the section and path of a node", () => {
    expect(sectionOf(50)).toBe("boss");
    expect(sectionOf(46)).toBe("diamonds");
    expect(sectionOf(37)).toBe("islands");
    expect(sectionOf(19)).toBe("step2");
    expect(sectionOf(1)).toBe("step1");
    expect([pathOf(1), pathOf(10), pathOf(19), pathOf(36), pathOf(40)]).toEqual([
      1,
      1,
      1,
      9,
      undefined,
    ]);
  });

  it("validates node numbers", () => {
    expect(isNode(1) && isNode(50)).toBe(true);
    expect(isNode(0) || isNode(51) || isNode(2.5)).toBe(false);
  });
});

describe("pathLabel", () => {
  it("shows the step 1 and step 2 paths", () => {
    expect(pathLabel([7, 16, 23, 32])).toBe("Path 7/5");
    expect(pathLabel([43, 50])).toBeUndefined();
    expect(pathLabel([25])).toBe("Path –/7");
  });
});
