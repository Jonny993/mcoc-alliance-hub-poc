import { describe, expect, it } from "vitest";

import { calculatePrestige, maxPrestige } from "./calculate";
import { parseChampion, parseShared } from "./parse";
import {
  rarityFromStars,
  type PrestigeChampion,
  type PrestigeShared,
  type RankData,
} from "./types";

// Made-up numbers, small enough to check by hand. Not game data.
const shared: PrestigeShared = {
  statModifiers: {
    base: { hp: 0.1, attack: 0.2 },
    logSig: { hp: 0.1, attack: 0.2, growth: 0.5 },
    curveSig: { hp: 0, attack: 0, curve: "linear" },
    globalMod: { hp: 1, attack: 1 },
  },
  curves: { linear: { a: 0.01, b: 0, c: 0, exp: 1 } },
  rarities: { t7: { maxSignature: 200, globalGroups: ["global"] } },
};

function champion(overrides: Partial<RankData> = {}): PrestigeChampion {
  return {
    weights: { hp: 0.1, attack: 1 },
    groups: { sigGroup: ["curveSig"], global: ["globalMod"] },
    ranks: {
      t7: {
        5: {
          maxHp: 1000,
          attack: 100,
          ratingHp: 0.5,
          ratingAttack: 0.1,
          mods: ["base"],
          groups: [],
          sigMods: [],
          sigGroups: ["sigGroup"],
          ...overrides,
        },
      },
    },
    ascensions: {
      t7: [
        { tier: 1, attack: 0.1, health: 0.2, affectsPrestige: true },
        { tier: 2, attack: 0.1, health: 0.2, affectsPrestige: true },
      ],
    },
  };
}

const query = { rarity: "t7", rank: 5, signature: 0, ascension: 0 } as const;

describe("calculatePrestige", () => {
  it("raises the ratings by the modifiers and the rank multipliers", () => {
    // hp 100 -> 110 -> 165, attack 100 -> 120 -> 132
    expect(calculatePrestige(shared, champion(), query)).toBe(297);
  });

  it("applies the signature curve", () => {
    // sig 10: curve 0.1, hp 165 + ceil(165 * 0.1) = 182, attack 132 + ceil(132 * 0.1) = 146
    expect(calculatePrestige(shared, champion(), { ...query, signature: 10 })).toBe(328);
  });

  it("scales a modifier without a curve by the log of the signature", () => {
    const withLog = champion({ sigGroups: [], sigMods: ["logSig"] });
    const sig = 10;
    const factor = Math.log(sig) * 0.5;
    const hp = 165 + Math.ceil(165 * (0.1 + 0.1 * factor));
    const attack = 132 + Math.ceil(132 * (0.2 + 0.2 * factor));
    expect(calculatePrestige(shared, withLog, { ...query, signature: sig })).toBe(hp + attack);
  });

  it("adds the ascension bonus tier by tier", () => {
    // base 165 + 132; tier 1: ceil(132 * 0.1 + 165 * 0.2) = ceil(46.2) = 47
    expect(calculatePrestige(shared, champion(), { ...query, ascension: 1 })).toBe(344);
    // tier 2: factors 1.21 and 1.44: ceil(132 * 0.21 + 165 * 0.44) = ceil(100.32) = 101
    expect(calculatePrestige(shared, champion(), { ...query, ascension: 2 })).toBe(398);
  });

  it("ignores ascension tiers that do not affect prestige", () => {
    const data = champion();
    data.ascensions.t7 = [{ tier: 1, attack: 0.1, health: 0.2, affectsPrestige: false }];
    expect(calculatePrestige(shared, data, { ...query, ascension: 1 })).toBe(297);
  });

  it("uses the champion's groups and the rarity's global ones when the rank lists no modifiers", () => {
    const data = champion({ mods: [], groups: ["sigGroup"] });
    // sigGroup (zero hp/attack) and the global modifier (x2): hp 100 -> 200 -> 300, attack 100 -> 200 -> 220
    expect(calculatePrestige(shared, data, query)).toBe(520);
  });

  it("keeps four significant digits above 10,000", () => {
    const big = champion({ maxHp: 100_000, attack: 10_000 });
    // hp 10000 -> 11000 -> 16500, attack 10000 -> 12000 -> 13200: total 29700, minus 1 -> 29699 -> 29700
    expect(calculatePrestige(shared, big, query)).toBe(29_700);
  });

  it("returns null when the rarity or rank is missing", () => {
    expect(calculatePrestige(shared, champion(), { ...query, rank: 6 })).toBeNull();
    expect(calculatePrestige(shared, champion(), { ...query, rarity: "t6" })).toBeNull();
  });
});

describe("rarityFromStars", () => {
  it("maps 2-7 stars to the game's keys", () => {
    expect([2, 3, 4, 5, 6, 7].map(rarityFromStars)).toEqual(["un", "rar", "ep", "leg", "t6", "t7"]);
    expect(rarityFromStars(1)).toBeUndefined();
    expect(rarityFromStars(8)).toBeUndefined();
  });
});

describe("parsers", () => {
  const rawChampion = {
    ratingCalcs: { attack: { multiplier_weight: 1 }, max_hp: { multiplier_weight: 0.1 } },
    statModifiersGroupsMap: { g: { id: "g", stat_mods: ["base"] } },
    blueprint: {
      t7: {
        eligibleAscensionTiers: [
          { a: 0.1, h: 0.2, ap: true, ascensionTarget: { tier: 2 } },
          { a: 0.1, h: 0.2, ap: true, ascensionTarget: { tier: 1 } },
        ],
      },
    },
    hero: {
      t7: {
        "5": {
          hero_rating_hp: 0.5,
          hero_rating_attack: 0.1,
          stat_mods: ["base"],
          sig_mods_lookup: ["g"],
        },
      },
    },
    heroData: { t7: { "5": { max_hp: 1000, attack: 100 } } },
  };

  it("reads a champion file into the compact shape", () => {
    const parsed = parseChampion(rawChampion);
    expect(parsed.weights).toEqual({ hp: 0.1, attack: 1 });
    expect(parsed.ranks.t7?.[5]).toMatchObject({
      maxHp: 1000,
      attack: 100,
      ratingHp: 0.5,
      mods: ["base"],
      sigGroups: ["g"],
    });
    expect(parsed.ascensions.t7?.map((tier) => tier.tier)).toEqual([1, 2]);
  });

  it("reads the shared file", () => {
    const parsed = parseShared({
      statModifiers: {
        a: { hero_rating_hp: 0.1, hero_rating_attack: 0.2, grc: 0.87 },
        b: { hero_rating_hp: 0, hero_rating_attack: 0, rating_curve: "c" },
      },
      curves: { c: { a: 0.01, b: 0, c: 0, exp: 0.66 } },
      rarityPropertiesMap: { t7: { max_sig: 200, global_stat_mods_lookup: ["x"] } },
    });
    expect(parsed.statModifiers.a).toEqual({ hp: 0.1, attack: 0.2, growth: 0.87 });
    expect(parsed.statModifiers.b?.curve).toBe("c");
    expect(parsed.rarities.t7).toEqual({ maxSignature: 200, globalGroups: ["x"] });
  });

  it("rejects files with an unexpected shape", () => {
    expect(() => parseChampion({})).toThrow();
    expect(() => parseChampion({ ...rawChampion, hero: {}, heroData: {} })).toThrow(/No rarity/);
    expect(() => parseShared({ statModifiers: [], curves: {}, rarityPropertiesMap: {} })).toThrow();
  });
});

describe("maxPrestige", () => {
  it("is the top rank at signature 200 with every ascension tier", () => {
    const top = calculatePrestige(shared, champion(), {
      rarity: "t7",
      rank: 5,
      signature: 200,
      ascension: 2,
    });
    expect(top).not.toBeNull();
    expect(maxPrestige(shared, champion())).toBe(top);
  });

  it("is null without data for 5★ or higher", () => {
    expect(maxPrestige(shared, { ...champion(), ranks: {} })).toBeNull();
  });
});
