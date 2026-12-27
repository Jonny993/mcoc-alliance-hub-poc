import { describe, expect, it } from "vitest";

import { rarityLabel, readableEffect, releaseLabel, sideValues, signatureBonus } from "./values";

describe("sideValues", () => {
  it("reads the range of each side, glued together as the source leaves them", () => {
    expect(
      sideValues(
        "Attacker: +[17.33 - 26]% Block Proficiency.Defender: +[26 - 39]% Block Proficiency.",
      ),
    ).toEqual([
      { side: "Attacker", min: 17.33, max: 26 },
      { side: "Defender", min: 26, max: 39 },
    ]);
  });

  it("takes a fixed value as both ends, and nothing from a text without sides", () => {
    expect(sideValues("Attacker: +[2.25]% Critical Rating.")).toEqual([
      { side: "Attacker", min: 2.25, max: 2.25 },
    ]);
    expect(sideValues("+[8 - 16]% Prowess Effect Duration.")).toEqual([]);
  });
});

describe("signatureBonus", () => {
  it("goes in even steps between the two ends the source gives", () => {
    const bonus = signatureBonus({
      description: "Increase other bonuses from this Relic by +[0.38 - 75]%.",
    });
    expect(bonus).toHaveLength(201);
    expect(bonus?.[0]).toBe(0);
    expect(bonus?.[1]).toBeCloseTo(0.38, 1);
    expect(bonus?.[100]).toBeCloseTo(37.5);
    expect(bonus?.[200]).toBe(75);
  });

  it("keeps both ends when they do not fit an even step from zero", () => {
    const bonus = signatureBonus({
      description: "Increase other bonuses from this Relic by +[10 - 50]%.",
    });
    expect(bonus?.[1]).toBe(10);
    expect(bonus?.[200]).toBe(50);
  });

  it("is null for any other innate ability", () => {
    expect(signatureBonus({ description: "Max hits: 10." })).toBeNull();
    expect(signatureBonus(null)).toBeNull();
  });
});

describe("labels", () => {
  it("writes ranges without brackets", () => {
    expect(readableEffect("+[4 - 8]%  Attack Rating on Heavy Hits.")).toBe(
      "+4–8% Attack Rating on Heavy Hits.",
    );
  });

  it("shortens rarities in a row only", () => {
    expect(rarityLabel([7, 5, 6])).toBe("5–7★");
    expect(rarityLabel([1])).toBe("1★");
    expect(rarityLabel([3, 6])).toBe("3★ 6★");
  });

  it("writes the release day the same in every time zone", () => {
    expect(releaseLabel("2025-08-13")).toBe("13 Aug 2025");
  });
});
