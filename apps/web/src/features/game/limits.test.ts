import { describe, expect, it } from "vitest";

import { ascensionLimitsSchema, defaultAscensionLimits, parseAscensionLimits } from "./limits";

describe("parseAscensionLimits", () => {
  it("reads what was saved", () => {
    expect(parseAscensionLimits('{"sevenStar":5,"fourToSix":2}')).toEqual({
      sevenStar: 5,
      fourToSix: 2,
    });
  });

  it("falls back to the defaults when nothing usable is stored", () => {
    for (const stored of [undefined, "", "nonsense", '{"sevenStar":12,"fourToSix":1}']) {
      expect(parseAscensionLimits(stored)).toEqual(defaultAscensionLimits);
    }
  });
});

describe("ascensionLimitsSchema", () => {
  it("takes the form values and refuses levels the database cannot hold", () => {
    expect(ascensionLimitsSchema.parse({ sevenStar: "4", fourToSix: "1" })).toEqual({
      sevenStar: 4,
      fourToSix: 1,
    });
    expect(ascensionLimitsSchema.safeParse({ sevenStar: "10", fourToSix: "1" }).success).toBe(
      false,
    );
  });
});
