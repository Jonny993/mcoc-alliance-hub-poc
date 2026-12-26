import type { PrestigeChampion, PrestigeQuery, PrestigeShared, RankData } from "./types";

/**
 * Computes a champion's base prestige (the "hero rating") the way the game's prestige calculator
 * does. Returns null when the data has no entry for the requested rarity and rank.
 *
 * Steps: health and attack are turned into ratings, raised by each modifier (rounding up after
 * every step), then by the rank multipliers, then by the signature modifiers, then by the ascension
 * tiers. The result keeps four significant digits above 10,000.
 */
export function calculatePrestige(
  shared: PrestigeShared,
  champion: PrestigeChampion,
  query: PrestigeQuery,
): number | null {
  const rank = champion.ranks[query.rarity]?.[query.rank];
  if (!rank) return null;

  let hp = Math.ceil(rank.maxHp * champion.weights.hp);
  let attack = Math.ceil(rank.attack * champion.weights.attack);

  for (const id of baseModifiers(shared, champion, rank, query)) {
    const modifier = shared.statModifiers[id];
    if (!modifier) continue;
    hp += Math.ceil(hp * modifier.hp);
    attack += Math.ceil(attack * modifier.attack);
  }
  if (rank.ratingHp !== null) {
    hp += Math.ceil(hp * rank.ratingHp);
    attack += Math.ceil(attack * (rank.ratingAttack ?? 0));
  }

  if (query.signature > 0) {
    for (const id of signatureModifiers(champion, rank)) {
      const modifier = shared.statModifiers[id];
      if (!modifier) continue;
      const curve = modifier.curve ? shared.curves[modifier.curve] : undefined;
      let extraHp: number;
      let extraAttack: number;
      if (curve) {
        const value =
          curve.a * Math.pow(query.signature, curve.exp) + curve.b * query.signature + curve.c;
        extraHp = value;
        extraAttack = value;
      } else {
        const value = Math.log(query.signature) * (modifier.growth ?? 0);
        extraHp = modifier.hp * value;
        extraAttack = modifier.attack * value;
      }
      hp += Math.ceil(hp * (modifier.hp + extraHp));
      attack += Math.ceil(attack * (modifier.attack + extraAttack));
    }
  }

  let total = hp + attack;
  total += ascensionBonus(champion, query, hp, attack);
  return total <= 10_000 ? total : Number.parseFloat((total - 1).toPrecision(4));
}

/** Modifiers listed on the rank win; otherwise the champion's groups plus the rarity's global ones. */
function baseModifiers(
  shared: PrestigeShared,
  champion: PrestigeChampion,
  rank: RankData,
  query: PrestigeQuery,
): string[] {
  if (rank.mods.length > 0) return rank.mods;
  return [
    ...rank.groups.flatMap((group) => champion.groups[group] ?? []),
    ...globalModifiers(shared, champion, query),
  ];
}

function signatureModifiers(champion: PrestigeChampion, rank: RankData): string[] {
  if (rank.sigMods.length > 0) return rank.sigMods;
  return rank.sigGroups.flatMap((group) => champion.groups[group] ?? []);
}

function globalModifiers(
  shared: PrestigeShared,
  champion: PrestigeChampion,
  query: PrestigeQuery,
): string[] {
  const groups = shared.rarities[query.rarity]?.globalGroups ?? [];
  return groups.flatMap((group) => champion.groups[group] ?? []);
}

function ascensionBonus(
  champion: PrestigeChampion,
  query: PrestigeQuery,
  hp: number,
  attack: number,
): number {
  let attackFactor = 1;
  let healthFactor = 1;
  let counts = false;
  for (const tier of champion.ascensions[query.rarity] ?? []) {
    if (tier.tier > query.ascension) break;
    if (tier.affectsPrestige) counts = true;
    attackFactor *= 1 + tier.attack;
    healthFactor *= 1 + tier.health;
  }
  if (!counts) return 0;
  return Math.ceil(attack * (attackFactor - 1) + hp * (healthFactor - 1));
}

/**
 * The best prestige a champion can reach: its highest rarity and rank, signature 200 and every
 * ascension tier. Null when the champion has no data for 5★ or higher.
 */
export function maxPrestige(shared: PrestigeShared, champion: PrestigeChampion): number | null {
  for (const rarity of ["t7", "t6", "leg"] as const) {
    const ranks = champion.ranks[rarity];
    if (!ranks) continue;
    const rank = Math.max(...Object.keys(ranks).map(Number));
    const ascension = Math.max(0, ...(champion.ascensions[rarity] ?? []).map((tier) => tier.tier));
    const value = calculatePrestige(shared, champion, { rarity, rank, signature: 200, ascension });
    if (value !== null) return value;
  }
  return null;
}
