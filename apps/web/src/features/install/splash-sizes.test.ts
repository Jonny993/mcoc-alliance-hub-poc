import { describe, expect, it } from "vitest";

import { isSplashSize, splashDevices, splashStartupImages } from "./splash-sizes";

describe("splash sizes", () => {
  it("declares one launch image per device, each with its own media query", () => {
    expect(splashStartupImages).toHaveLength(splashDevices.length);
    expect(new Set(splashStartupImages.map((image) => image.media)).size).toBe(
      splashDevices.length,
    );
  });

  it("accepts only declared pixel sizes", () => {
    expect(isSplashSize(1170, 2532)).toBe(true);
    expect(isSplashSize(100, 100)).toBe(false);
  });
});
