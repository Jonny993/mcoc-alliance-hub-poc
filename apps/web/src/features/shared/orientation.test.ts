import { describe, expect, it } from "vitest";

import { preferredOrientation } from "./orientation";

describe("preferredOrientation", () => {
  it("keeps phones upright, however they are held", () => {
    expect(preferredOrientation(393, 852)).toBe("portrait");
    expect(preferredOrientation(932, 430)).toBe("portrait");
  });

  it("lays tablets on their side", () => {
    expect(preferredOrientation(800, 1280)).toBe("landscape");
    expect(preferredOrientation(1180, 820)).toBe("landscape");
  });
});
