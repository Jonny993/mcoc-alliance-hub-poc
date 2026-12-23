import { describe, expect, it } from "vitest";

import { defaultAscensionLimits as limits } from "../game/limits";

import {
  dedupeImportedCards,
  mergeImportedCard,
  needsVerification,
  resolveReviewedRow,
  type ImportedCard,
  type RosterValues,
} from "./import-merge";

const card = (overrides: Partial<ImportedCard>): ImportedCard => ({
  source: "my-champions",
  championId: 1,
  stars: 7,
  rank: null,
  signature: null,
  ascension: 2,
  awakened: true,
  ...overrides,
});

const stored = (overrides: Partial<RosterValues> = {}): RosterValues => ({
  rank: 5,
  signature: 120,
  ascension: 0,
  rankEstimated: false,
  signatureEstimated: false,
  ...overrides,
});

describe("mergeImportedCard: My Champions into a new entry", () => {
  it("reads awakened, ascension and stars, and estimates rank and signature", () => {
    expect(mergeImportedCard(null, card({}), limits)).toEqual({
      rank: 4,
      signature: 200,
      ascension: 2,
      rankEstimated: true,
      signatureEstimated: true,
    });
  });

  it("uses the maximum rank and a signature capped by rarity below 7 stars", () => {
    expect(mergeImportedCard(null, card({ stars: 4, ascension: 0 }), limits)).toMatchObject({
      rank: 5,
      signature: 99,
    });
    expect(mergeImportedCard(null, card({ stars: 2, ascension: 0 }), limits)).toMatchObject({
      rank: 3,
    });
  });

  it("reads gold stars as signature 0 without calling it an estimate", () => {
    expect(mergeImportedCard(null, card({ awakened: false }), limits)).toMatchObject({
      signature: 0,
      signatureEstimated: false,
      rankEstimated: true,
    });
  });

  it("limits the ascension to what the rarity allows", () => {
    expect(mergeImportedCard(null, card({ stars: 5, ascension: 3 }), limits).ascension).toBe(1);
    expect(mergeImportedCard(null, card({ stars: 3, ascension: 2 }), limits).ascension).toBe(0);
  });

  it("treats an unreadable star colour or badge as unknown", () => {
    expect(
      mergeImportedCard(null, card({ awakened: null, ascension: null }), limits),
    ).toMatchObject({
      signature: 200,
      signatureEstimated: true,
      ascension: 0,
    });
  });
});

describe("mergeImportedCard: My Champions into an existing entry", () => {
  it("never replaces a rank or signature that was typed or read", () => {
    expect(mergeImportedCard(stored(), card({}), limits)).toEqual({
      rank: 5,
      signature: 120,
      ascension: 2,
      rankEstimated: false,
      signatureEstimated: false,
    });
  });

  it("keeps an earlier estimate as it is", () => {
    const earlier = stored({ rankEstimated: true, signatureEstimated: true });
    expect(mergeImportedCard(earlier, card({}), limits)).toMatchObject({
      rank: 5,
      signature: 120,
      rankEstimated: true,
      signatureEstimated: true,
    });
  });

  it("sets signature 0 when the stars are now gold", () => {
    expect(mergeImportedCard(stored(), card({ awakened: false }), limits)).toMatchObject({
      signature: 0,
      signatureEstimated: false,
    });
  });

  it("estimates the signature again when a champion stored as not awakened is now awakened", () => {
    expect(
      mergeImportedCard(stored({ signature: 0 }), card({ awakened: true }), limits),
    ).toMatchObject({
      signature: 200,
      signatureEstimated: true,
    });
  });

  it("keeps the stored ascension when the badge could not be read", () => {
    expect(
      mergeImportedCard(stored({ ascension: 1 }), card({ ascension: null }), limits).ascension,
    ).toBe(1);
  });
});

describe("mergeImportedCard: Battle Deck", () => {
  const battleDeck = card({
    source: "battle-deck",
    rank: 5,
    signature: 200,
    awakened: null,
    ascension: 1,
  });

  it("is the truth for rank and signature in a new entry", () => {
    expect(mergeImportedCard(null, battleDeck, limits)).toEqual({
      rank: 5,
      signature: 200,
      ascension: 1,
      rankEstimated: false,
      signatureEstimated: false,
    });
  });

  it("replaces estimates and clears the flags", () => {
    const earlier = stored({
      rank: 4,
      signature: 200,
      rankEstimated: true,
      signatureEstimated: true,
    });
    expect(mergeImportedCard(earlier, { ...battleDeck, rank: 6, signature: 150 }, limits)).toEqual({
      rank: 6,
      signature: 150,
      ascension: 1,
      rankEstimated: false,
      signatureEstimated: false,
    });
  });

  it("keeps what it could not read", () => {
    const earlier = stored({ signatureEstimated: true });
    expect(mergeImportedCard(earlier, { ...battleDeck, signature: null }, limits)).toMatchObject({
      rank: 5,
      signature: 120,
      signatureEstimated: true,
    });
  });

  it("caps the signature by rarity", () => {
    expect(
      mergeImportedCard(null, { ...battleDeck, stars: 4, signature: 150 }, limits).signature,
    ).toBe(99);
  });
});

describe("dedupeImportedCards", () => {
  it("merges the same champion at the same stars, Battle Deck first", () => {
    const merged = dedupeImportedCards([
      card({ awakened: true, ascension: 2 }),
      card({ source: "battle-deck", rank: 5, signature: 180, awakened: null, ascension: null }),
    ]);
    expect(merged).toHaveLength(1);
    expect(merged[0]).toMatchObject({
      source: "battle-deck",
      rank: 5,
      signature: 180,
      awakened: true,
      ascension: 2,
    });
  });

  it("keeps the same champion at another star level as a separate entry", () => {
    expect(dedupeImportedCards([card({ stars: 7 }), card({ stars: 6 })])).toHaveLength(2);
  });

  it("drops a card that appears in two overlapping screenshots", () => {
    expect(dedupeImportedCards([card({}), card({})])).toHaveLength(1);
  });
});

describe("needsVerification", () => {
  it("is true when either number is a guess", () => {
    expect(needsVerification({ rankEstimated: true, signatureEstimated: false })).toBe(true);
    expect(needsVerification({ rankEstimated: false, signatureEstimated: true })).toBe(true);
    expect(needsVerification({ rankEstimated: false, signatureEstimated: false })).toBe(false);
  });
});

describe("resolveReviewedRow", () => {
  const row = {
    stars: 7,
    rank: 4,
    signature: 200,
    ascension: 2,
    rankEstimated: true,
    signatureEstimated: true,
    awakened: true as boolean | null,
  };

  it("saves the estimates of a new entry, flagged", () => {
    expect(resolveReviewedRow(null, row, limits)).toEqual({
      rank: 4,
      signature: 200,
      ascension: 2,
      rankEstimated: true,
      signatureEstimated: true,
    });
  });

  it("keeps the numbers already in the roster when the review only guessed", () => {
    expect(resolveReviewedRow(stored(), row, limits)).toEqual({
      rank: 5,
      signature: 120,
      ascension: 2,
      rankEstimated: false,
      signatureEstimated: false,
    });
  });

  it("saves numbers that were read or changed in the review", () => {
    expect(
      resolveReviewedRow(
        stored(),
        {
          ...row,
          rank: 6,
          signature: 150,
          rankEstimated: false,
          signatureEstimated: false,
        },
        limits,
      ),
    ).toEqual({
      rank: 6,
      signature: 150,
      ascension: 2,
      rankEstimated: false,
      signatureEstimated: false,
    });
  });

  it("saves a signature of 0 read from gold stars", () => {
    expect(
      resolveReviewedRow(
        stored(),
        {
          ...row,
          signature: 0,
          signatureEstimated: false,
          awakened: false,
        },
        limits,
      ),
    ).toMatchObject({ signature: 0, signatureEstimated: false, rankEstimated: false, rank: 5 });
  });
});
