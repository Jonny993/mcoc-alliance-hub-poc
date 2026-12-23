import { describe, expect, it } from "vitest";

import {
  ascensionLabel,
  ascensionOptionsFor,
  defaultRankFor,
  maxAscensionFor,
  maxRankFor,
  rankOptionsFor,
  maxSignatureFor,
  normalizeSignature,
  rosterInputSchema,
  rosterRemoveSchema,
  starOptionsFor,
  starsAllowed,
} from "./schema";
import { defaultAscensionLimits as limits } from "../game/limits";

const valid = {
  memberId: "1",
  championId: "2",
  stars: "7",
  rank: "5",
  signature: "200",
  ascension: "1",
};

describe("rosterInputSchema", () => {
  it("accepts form values and converts them to numbers", () => {
    expect(rosterInputSchema(limits).parse(valid)).toEqual({
      memberId: 1,
      championId: 2,
      stars: 7,
      rank: 5,
      signature: 200,
      ascension: 1,
    });
  });

  it("treats an empty signature as 0", () => {
    expect(rosterInputSchema(limits).parse({ ...valid, signature: "" }).signature).toBe(0);
  });

  it.each([
    ["stars", "8"],
    ["stars", "0"],
    ["rank", "7"],
    ["signature", "201"],
    ["signature", "-1"],
    ["signature", "1.5"],
    ["ascension", "10"],
    ["memberId", "0"],
    ["championId", "abc"],
  ])("rejects %s = %s", (field, value) => {
    expect(rosterInputSchema(limits).safeParse({ ...valid, [field]: value }).success).toBe(false);
  });

  it("explains the first problem in plain words", () => {
    const result = rosterInputSchema(limits).safeParse({ ...valid, rank: "9" });
    expect(result.success ? "" : result.error.issues[0]?.message).toBe(
      "Rank must be between 1 and 6",
    );
  });
});

describe("rosterRemoveSchema", () => {
  it("needs an entry and a member", () => {
    expect(rosterRemoveSchema.safeParse({ entryId: "3", memberId: "1" }).success).toBe(true);
    expect(rosterRemoveSchema.safeParse({ entryId: "3" }).success).toBe(false);
  });
});

describe("starsAllowed", () => {
  it("limits stars to the champion's highest rarity when known", () => {
    expect(starsAllowed(7, 6)).toBe(false);
    expect(starsAllowed(6, 6)).toBe(true);
    expect(starsAllowed(7, null)).toBe(true);
  });
});

describe("ascensionLabel", () => {
  it("labels levels", () => {
    expect(ascensionLabel(0)).toBe("None");
    expect(ascensionLabel(2)).toBe("A2");
  });
});

describe("starOptionsFor", () => {
  it("offers only the star levels the champion has", () => {
    expect(starOptionsFor(6)).toEqual([6, 5, 4, 3, 2, 1]);
    expect(starOptionsFor(7)).toEqual([7, 6, 5, 4, 3, 2, 1]);
    expect(starOptionsFor(null)).toHaveLength(7);
  });
});

describe("rosterInputSchema entryId", () => {
  it("is optional", () => {
    expect(rosterInputSchema(limits).parse({ ...valid, entryId: "9" }).entryId).toBe(9);
    expect(rosterInputSchema(limits).parse(valid).entryId).toBeUndefined();
  });
});

describe("normalizeSignature", () => {
  it.each([
    ["555", "200"],
    ["05555", "200"],
    ["0", "0"],
    ["007", "7"],
    ["80", "80"],
    ["", ""],
    ["abc", ""],
    ["1a2", "12"],
  ])("%j becomes %j", (input, expected) => {
    expect(normalizeSignature(input)).toBe(expected);
  });
});

describe("ascension by rarity", () => {
  it("follows the configured levels at 4★ and above and none below", () => {
    expect([7, 6, 5, 4, 3, 2, 1].map((stars) => maxAscensionFor(stars, limits))).toEqual([
      4, 1, 1, 1, 0, 0, 0,
    ]);
    expect(ascensionOptionsFor(7, limits)).toEqual([0, 1, 2, 3, 4]);
    expect(ascensionOptionsFor(3, limits)).toEqual([0]);
  });

  it("accepts a level the hub admin has added", () => {
    const raised = { sevenStar: 5, fourToSix: 2 };
    const input = { ...valid, stars: "7", ascension: "5" };
    expect(rosterInputSchema(raised).safeParse(input).success).toBe(true);
    expect(rosterInputSchema(limits).safeParse(input).success).toBe(false);
  });

  it("rejects an ascension the rarity cannot have", () => {
    expect(
      rosterInputSchema(limits).safeParse({ ...valid, stars: "6", ascension: "2" }).success,
    ).toBe(false);
    expect(
      rosterInputSchema(limits).safeParse({ ...valid, stars: "3", ascension: "1" }).success,
    ).toBe(false);
    expect(
      rosterInputSchema(limits).safeParse({ ...valid, stars: "7", ascension: "2" }).success,
    ).toBe(true);
    const result = rosterInputSchema(limits).safeParse({ ...valid, stars: "5", ascension: "2" });
    expect(result.success ? "" : result.error.issues[0]?.message).toBe(
      "5★ champions can only be ascended up to A1",
    );
  });
});

describe("signature by rarity", () => {
  it("tops at 99 up to 4★ and 200 from 5★", () => {
    expect([7, 6, 5, 4, 3, 2, 1].map(maxSignatureFor)).toEqual([200, 200, 200, 99, 99, 99, 99]);
  });

  it("rejects a signature above the rarity's maximum", () => {
    expect(
      rosterInputSchema(limits).safeParse({
        ...valid,
        stars: "4",
        rank: "3",
        signature: "100",
        ascension: "0",
      }).success,
    ).toBe(false);
    expect(
      rosterInputSchema(limits).safeParse({
        ...valid,
        stars: "4",
        rank: "3",
        signature: "99",
        ascension: "0",
      }).success,
    ).toBe(true);
    const result = rosterInputSchema(limits).safeParse({
      ...valid,
      stars: "2",
      rank: "2",
      signature: "150",
      ascension: "0",
    });
    expect(result.success ? "" : result.error.issues[0]?.message).toBe(
      "Signature must be between 0 and 99 for 2★ champions",
    );
  });

  it("clamps typed values to a given maximum", () => {
    expect(normalizeSignature("555", 99)).toBe("99");
    expect(normalizeSignature("42", 99)).toBe("42");
  });
});

describe("rank by rarity", () => {
  it("follows the rank table of the game", () => {
    expect([1, 2, 3, 4, 5, 6, 7].map(maxRankFor)).toEqual([2, 3, 4, 5, 5, 5, 6]);
    expect(rankOptionsFor(7)).toEqual([6, 5, 4, 3, 2, 1]);
    expect(rankOptionsFor(6)).toEqual([5, 4, 3, 2, 1]);
    expect(rankOptionsFor(1)).toEqual([2, 1]);
  });

  it("rejects a rank above the rarity's maximum", () => {
    expect(rosterInputSchema(limits).safeParse({ ...valid, stars: "7", rank: "6" }).success).toBe(
      true,
    );
    expect(
      rosterInputSchema(limits).safeParse({
        ...valid,
        stars: "3",
        rank: "5",
        ascension: "0",
        signature: "9",
      }).success,
    ).toBe(false);
    const result = rosterInputSchema(limits).safeParse({
      ...valid,
      stars: "6",
      rank: "6",
      ascension: "0",
    });
    expect(result.success ? "" : result.error.issues[0]?.message).toBe(
      "Rank must be between 1 and 5 for 6★ champions",
    );
  });
});

describe("defaultRankFor", () => {
  it("starts at the maximum rank, except 7★ at R4", () => {
    expect([1, 2, 3, 4, 5, 6, 7].map(defaultRankFor)).toEqual([2, 3, 4, 5, 5, 5, 4]);
  });
});
