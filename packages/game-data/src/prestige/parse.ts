import {
  PRESTIGE_RARITIES,
  type AscensionTier,
  type PrestigeChampion,
  type PrestigeRarity,
  type PrestigeShared,
  type RankData,
  type StatModifier,
} from "./types";

type Json = Record<string, unknown>;

function isObject(value: unknown): value is Json {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function num(value: unknown, fallback?: number): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (fallback !== undefined && (value === undefined || value === null)) return fallback;
  throw new Error(`Expected a number, got ${JSON.stringify(value)}`);
}

function strings(value: unknown): string[] {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value) || value.some((item) => typeof item !== "string")) {
    throw new Error("Expected a list of strings");
  }
  return value as string[];
}

function obj(value: unknown, what: string): Json {
  if (!isObject(value)) throw new Error(`Expected ${what} to be an object`);
  return value;
}

/** Reads the data shared by all champions. Throws when the shape is not the expected one. */
export function parseShared(raw: unknown): PrestigeShared {
  const source = obj(raw, "the shared prestige data");
  const statModifiers: Record<string, StatModifier> = {};
  for (const [id, value] of Object.entries(obj(source.statModifiers, "statModifiers"))) {
    const entry = obj(value, `statModifiers.${id}`);
    const modifier: StatModifier = {
      hp: num(entry.hero_rating_hp, 0),
      attack: num(entry.hero_rating_attack, 0),
    };
    const growth = entry.grc ?? entry.growth_rating_const;
    if (growth !== undefined) modifier.growth = num(growth);
    if (typeof entry.rating_curve === "string") modifier.curve = entry.rating_curve;
    statModifiers[id] = modifier;
  }
  const curves: PrestigeShared["curves"] = {};
  for (const [id, value] of Object.entries(obj(source.curves, "curves"))) {
    const entry = obj(value, `curves.${id}`);
    curves[id] = {
      a: num(entry.a, 0),
      b: num(entry.b, 0),
      c: num(entry.c, 0),
      exp: num(entry.exp, 1),
    };
  }
  const rarities: PrestigeShared["rarities"] = {};
  for (const [id, value] of Object.entries(
    obj(source.rarityPropertiesMap, "rarityPropertiesMap"),
  )) {
    const entry = obj(value, `rarityPropertiesMap.${id}`);
    rarities[id] = {
      maxSignature: num(entry.max_sig, 0),
      globalGroups: strings(entry.global_stat_mods_lookup),
    };
  }
  return { statModifiers, curves, rarities };
}

/** Reads one champion's file. Throws when the shape is not the expected one. */
export function parseChampion(raw: unknown): PrestigeChampion {
  const source = obj(raw, "the champion prestige data");
  const calcs = obj(source.ratingCalcs, "ratingCalcs");
  const weights = {
    hp: num(obj(calcs.max_hp ?? {}, "ratingCalcs.max_hp").multiplier_weight, 1),
    attack: num(obj(calcs.attack ?? {}, "ratingCalcs.attack").multiplier_weight, 1),
  };

  const groups: Record<string, string[]> = {};
  for (const [id, value] of Object.entries(obj(source.statModifiersGroupsMap ?? {}, "groups"))) {
    groups[id] = strings(obj(value, `groups.${id}`).stat_mods);
  }

  const hero = obj(source.hero, "hero");
  const heroData = obj(source.heroData, "heroData");
  const ranks: PrestigeChampion["ranks"] = {};
  for (const rarity of PRESTIGE_RARITIES) {
    const byRank = hero[rarity];
    const stats = heroData[rarity];
    if (!isObject(byRank) || !isObject(stats)) continue;
    const entries: Record<number, RankData> = {};
    for (const [rank, value] of Object.entries(byRank)) {
      const entry = obj(value, `hero.${rarity}.${rank}`);
      const computed = stats[rank];
      if (!isObject(computed)) continue;
      entries[Number(rank)] = {
        maxHp: num(computed.max_hp),
        attack: num(computed.attack),
        ratingHp: typeof entry.hero_rating_hp === "number" ? entry.hero_rating_hp : null,
        ratingAttack:
          typeof entry.hero_rating_attack === "number" ? entry.hero_rating_attack : null,
        mods: strings(entry.stat_mods),
        groups: strings(entry.stat_mods_lookup),
        sigMods: strings(entry.sig_mods),
        sigGroups: strings(entry.sig_mods_lookup),
      };
    }
    if (Object.keys(entries).length > 0) ranks[rarity as PrestigeRarity] = entries;
  }

  const ascensions: PrestigeChampion["ascensions"] = {};
  const blueprint = obj(source.blueprint ?? {}, "blueprint");
  for (const rarity of PRESTIGE_RARITIES) {
    const entry = blueprint[rarity];
    if (!isObject(entry) || !Array.isArray(entry.eligibleAscensionTiers)) continue;
    const tiers: AscensionTier[] = [];
    for (const tier of entry.eligibleAscensionTiers as unknown[]) {
      const item = obj(tier, "ascension tier");
      tiers.push({
        tier: num(obj(item.ascensionTarget, "ascensionTarget").tier),
        attack: num(item.a, 0),
        health: num(item.h, 0),
        affectsPrestige: item.ap === true,
      });
    }
    if (tiers.length > 0)
      ascensions[rarity as PrestigeRarity] = tiers.sort((a, b) => a.tier - b.tier);
  }

  if (Object.keys(ranks).length === 0) throw new Error("No rarity with rank data");
  return { weights, groups, ranks, ascensions };
}
