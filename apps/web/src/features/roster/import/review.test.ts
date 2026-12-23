import type { ImportedCard } from "@mcoc/roster-import";
import { describe, expect, it } from "vitest";

import { defaultAscensionLimits as limits } from "../../game/limits";

import type { ChampionOption } from "../types";
import {
  duplicateKeys,
  orderByAttention,
  rowProblem,
  screenshotReport,
  summarize,
  toReviewRows,
  type ReviewRow,
} from "./review";

const champion = (id: number, name: string, maxRarity: number | null = 7): ChampionOption => ({
  id,
  name,
  championClass: "skill",
  portraitUrl: "",
  imageUrl: null,
  maxRarity,
});
const champions = [champion(1, "Dust"), champion(2, "Korg"), champion(3, "Abomination", 6)];

const card = (extra: Partial<ImportedCard> = {}): ImportedCard => ({
  championId: "1",
  alternatives: ["2"],
  stars: 7,
  rank: 5,
  signature: 200,
  ascension: 2,
  awakened: null,
  seen: 1,
  issues: [],
  source: {} as ImportedCard["source"],
  ...extra,
});

describe("toReviewRows", () => {
  it("maps what was read to a row", () => {
    const [row] = toReviewRows([card()], champions, limits);
    expect(row).toMatchObject({
      championId: 1,
      alternatives: [2],
      stars: 7,
      rank: 5,
      signature: 200,
      ascension: 2,
      notes: [],
    });
  });

  it("fills unreadable values with defaults and says so", () => {
    const [row] = toReviewRows(
      [card({ rank: null, signature: null, ascension: null, issues: ["unreadable"] })],
      champions,
      limits,
    );
    expect(row).toMatchObject({ rank: 4, signature: 200, ascension: 0 });
    expect(row!.notes).toHaveLength(1);
  });

  it("pulls impossible values to the nearest allowed one", () => {
    const [row] = toReviewRows(
      [card({ stars: 6, rank: 6, signature: 200, ascension: 2 })],
      champions,
      limits,
    );
    expect(row).toMatchObject({ rank: 5, ascension: 1 });
    expect(row!.notes.join(" ")).toMatch(/adjusted/);
  });

  it("leaves the champion empty for an unknown id and puts cards to check first", () => {
    const rows = toReviewRows(
      [card(), card({ championId: "999", issues: ["low-confidence"] })],
      champions,
      limits,
    );
    expect(rows[0]!.championId).toBeNull();
    expect(rows[1]!.championId).toBe(1);
  });
});

describe("toReviewRows: estimated values", () => {
  it("reads values from a Battle Deck card as read", () => {
    const [row] = toReviewRows([card()], champions, limits);
    expect(row).toMatchObject({ rankEstimated: false, signatureEstimated: false });
  });

  it("marks rank and signature as estimated for a My Champions card with silver stars", () => {
    const [row] = toReviewRows(
      [card({ rank: null, signature: null, awakened: true })],
      champions,
      limits,
    );
    expect(row).toMatchObject({
      rank: 4,
      signature: 200,
      rankEstimated: true,
      signatureEstimated: true,
      awakened: true,
    });
    expect(row!.notes).toEqual([]);
  });

  it("reads gold stars as a signature of 0, not as a guess", () => {
    const [row] = toReviewRows(
      [card({ rank: null, signature: null, awakened: false })],
      champions,
      limits,
    );
    expect(row).toMatchObject({ signature: 0, signatureEstimated: false, rankEstimated: true });
  });
});

describe("rowProblem", () => {
  const base: ReviewRow = {
    key: "0",
    championId: 1,
    alternatives: [],
    stars: 7,
    rank: 5,
    signature: 200,
    ascension: 2,
    rankEstimated: false,
    signatureEstimated: false,
    awakened: null,
    seen: 1,
    notes: [],
  };
  it("accepts a good row", () => {
    expect(rowProblem(base, 10, champions, limits)).toBeUndefined();
  });
  it.each([
    [{ championId: null }, /Pick the champion/],
    [{ championId: 3 }, /not available at 7★/],
    [{ rank: 7 }, /Rank/],
    [{ stars: 3, rank: 4, signature: 50, ascension: 1 }, /cannot be ascended/],
  ])("rejects %j", (change, message) => {
    expect(rowProblem({ ...base, ...change }, 10, champions, limits)).toMatch(message);
  });
});

describe("summarize", () => {
  const row = (championId: number, stars: number): ReviewRow => ({
    key: `${championId}${stars}`,
    championId,
    alternatives: [],
    stars,
    rank: 5,
    signature: 200,
    ascension: 0,
    rankEstimated: false,
    signatureEstimated: false,
    awakened: null,
    seen: 1,
    notes: [],
  });
  it("counts new, updated and invalid rows, and the same champion at another rarity is new", () => {
    const rows = [row(1, 7), row(1, 6), row(2, 7), { ...row(2, 6), championId: null }];
    expect(summarize(rows, [{ championId: 1, stars: 7 }], 10, champions, limits)).toEqual({
      create: 2,
      update: 1,
      invalid: 1,
    });
    // The same champion and rarity twice: the second one has to be fixed or dropped.
    expect(summarize([row(1, 7), row(1, 7)], [], 10, champions, limits)).toEqual({
      create: 1,
      update: 0,
      invalid: 1,
    });
  });
  it("finds rows that would overwrite each other", () => {
    expect([...duplicateKeys([row(1, 7), row(1, 7), row(1, 6)])]).toEqual(["1|7"]);
  });
});

describe("toReviewRows order", () => {
  it("puts the same champion at the same rarity one under the other", () => {
    const rows = toReviewRows(
      [
        card({ championId: "1" }),
        card({ championId: "2", issues: ["unreadable"] }),
        card({ championId: "1", stars: 6 }),
        card({ championId: "1" }),
      ],
      champions,
      limits,
    );
    expect(rows.map((r) => `${r.championId}|${r.stars}`).join(" ")).toMatch(/1\|7 1\|7/);
  });

  it("places a doubtful card right before the champion it looks like", () => {
    const rows = toReviewRows(
      [
        card({ championId: "2", alternatives: ["1"], issues: ["low-confidence"] }),
        card({ championId: "3", stars: 6 }),
        card({ championId: "1" }),
      ],
      champions,
      limits,
    );
    expect(rows.map((r) => r.championId)).toEqual([2, 1, 3]);
    expect(rows[0]!.notes.join(" ")).toMatch(/Dust just below/);
  });
});

describe("orderByAttention", () => {
  it("puts red cards first, then violet, then the rest", () => {
    const rows = toReviewRows(
      [
        card({ championId: "1" }),
        card({ championId: "2", issues: ["low-confidence"] }),
        card({ championId: "3", stars: 7 }),
      ],
      champions,
      limits,
    );
    const ordered = orderByAttention(rows, 1, champions, limits);
    // Abomination is not available at 7 stars (red), Korg is doubtful (violet), Dust is fine.
    expect(ordered.map((r) => r.championId)).toEqual([3, 2, 1]);
  });
});

describe("screenshotReport", () => {
  it("names the screenshots that gave no cards", () => {
    const report = screenshotReport(["a.png", "b.png", "c.png"], [9, 0, 19]);
    expect(report.missed).toContain("screenshot 2 (b.png)");
    expect(report.missed).not.toContain("a.png");
    expect(report.counts).toContain("9, 0, 19");
  });

  it("does not warn when every screenshot was read", () => {
    expect(screenshotReport(["a.png", "b.png"], [9, 24]).missed).toBeUndefined();
  });

  it("says nothing for a single screenshot", () => {
    expect(screenshotReport(["a.png"], [9])).toEqual({});
  });
});
