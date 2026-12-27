import "server-only";

import {
  championPrestige,
  championRelics,
  championStats,
  championSynergies,
  gameEffects,
  champions,
  relics,
  type ChampionClass,
  type Kit,
  type KitBlock,
  type KitTile,
  type RelicEffect,
  type RotationBlock,
} from "@mcoc/db/schema";
import { searchByName } from "@mcoc/ui/lib/champion-match";
import { asc, eq, inArray } from "drizzle-orm";

import { STAT_FIELDS, statRows, type StatRow } from "./stats";

import { championPortraitUrl, effectIconUrl, relicImageUrl } from "@/lib/assets";
import { db } from "@/lib/db";

import type { CatalogFilters } from "./filters";

type KitStored = Kit;

export interface CatalogChampion {
  slug: string;
  /** Best prestige the champion can reach (for sorting); null without prestige data. */
  maxPrestige?: number | null | undefined;
  name: string;
  championClass: ChampionClass;
  maxRarity: number | null;
  sourceUrl: string;
  imageUrl: string | null;
}

export interface CatalogPage {
  champions: CatalogChampion[];
  /** Champions per class for the current search, and the total. */
  counts: Partial<Record<ChampionClass, number>>;
  total: number;
}

export interface ChampionDetail extends CatalogChampion {
  /** Database id, for data that is looked up per champion (prestige). */
  championId: number;
  tags: string[];
  abilities: string[];
  /** Whether the champion can be ascended; null when the wiki does not say. */
  ascendable: boolean | null;
  /** How to use the champion, from the wiki: what the kit does, on attack, on defense. */
  usageMechanics: string | null;
  usageAttacker: string | null;
  usageDefender: string | null;
  /** Base stats with their rank among all champions; empty when the source has none. */
  stats: ChampionStat[];
  /** Icon and explanation of the abilities and immunities, by name; `focus:<name>` for stat focus. */
  effects: Record<string, EffectInfo>;
  /** Recommended relics, best pick first. */
  relics: RecommendedRelic[];
  /** The kit text and the ability, immunity and reaction tiles; null when the source has none. */
  kit: ChampionKitView | null;
  /** Rotations from mcoc.gg; null when it has none (the wiki notes are shown then). */
  howToPlay: RotationBlock[] | null;
  /** Hits of M1, L1 to L4, M2 and H, as codes ("CP": contact, physical). */
  hits: string[][] | null;
  /** What to focus on when picking stats, by name. */
  focus: { attack: string | null; defense: string | null };
  /** Synergies the champion gives and receives. */
  synergies: ChampionSynergy[];
}

export type KitTileView = Omit<KitTile, "icon"> & { iconUrl: string };

export interface ChampionRefView {
  slug: string;
  name: string;
  championClass: ChampionClass;
  portraitUrl: string;
  imageUrl: string | null;
}

/** A relic effect with the URL of its icon, when the data has one. */
function withIcon(effect: RelicEffect): RelicEffect & { iconUrl?: string } {
  return effect.icon ? { ...effect, iconUrl: effectIconUrl(effect.icon) } : effect;
}

/** The champion's kit as the details show it: text blocks and tiles with ready icon URLs. */
export interface ChampionKitView {
  blocks: KitBlock[];
  abilities: KitTileView[];
  immunities: KitTileView[];
  reacts: KitTileView[];
  counterAbilities: KitTileView[];
  strongMatchups: ChampionRefView[];
  strongCounters: ChampionRefView[];
}

export type ChampionStat = StatRow & { iconUrl: string };

export interface EffectInfo {
  iconUrl: string;
  /** The source's icon name, which picks the colour of a stat focus tile. */
  icon: string;
  description: string | null;
}

export interface SynergyPartner {
  name: string;
  championClass?: ChampionClass;
  portraitUrl?: string;
  imageUrl?: string | null;
}

export interface ChampionSynergy {
  name: string;
  description: string;
  partners: SynergyPartner[];
}

export interface RecommendedRelic {
  /** Identifier in the source, for the link to the relic. */
  sourceId: number;
  name: string;
  /** Our own copy of the relic art; null when the relic has none. */
  imageUrl: string | null;
  relicType: string;
  striker: string | null;
  innate: RelicEffect | null;
  abilities: RelicEffect[];
  attributes: RelicEffect[];
  picks: string[];
}

type StoredRelic = {
  sourceId: number;
  name: string;
  image: string | null;
  relicType: string;
  striker: string | null;
  innate: RelicEffect | null;
  abilities: RelicEffect[];
  attributes: RelicEffect[];
  picks: string[];
};

type EffectRow = { kind: string; name: string; icon: string; description: string | null };

/** The game's relic attributes by name: a pick need not be one of its relic's own. */
function relicAttributeMap(effectRows: readonly EffectRow[]): Map<string, RelicEffect> {
  return new Map(
    effectRows
      .filter((effect) => effect.kind === "relic-attribute")
      .map((effect) => [
        effect.name,
        { name: effect.name, description: effect.description ?? "", icon: effect.icon },
      ]),
  );
}

/** Relics as the details show them: icons resolved, picked attributes completed. */
function recommendedRelics(
  stored: readonly StoredRelic[],
  relicAttributes: ReadonlyMap<string, RelicEffect>,
): RecommendedRelic[] {
  return stored.map(({ image, ...relic }) => ({
    ...relic,
    abilities: relic.abilities.map(withIcon),
    // A picked attribute need not be one of the relic's own: add it from the game's list.
    attributes: [
      ...relic.attributes,
      ...relic.picks.flatMap((name) => {
        const known = [...relic.abilities, ...relic.attributes].some((e) => e.name === name);
        const found = relicAttributes.get(name);
        return known || !found ? [] : [found];
      }),
    ].map(withIcon),
    innate: relic.innate ? withIcon(relic.innate) : null,
    imageUrl: image ? relicImageUrl(image) : null,
  }));
}

/** Icon and explanation of the stat focus of a champion, by `focus:<name>`. */
function focusEffects(
  effectRows: readonly EffectRow[],
  focus: { attack: string | null; defense: string | null },
): Record<string, EffectInfo> {
  const effects: Record<string, EffectInfo> = {};
  for (const effect of effectRows) {
    if (effect.kind !== "focus" || ![focus.attack, focus.defense].includes(effect.name)) continue;
    effects[`focus:${effect.name}`] = {
      iconUrl: effectIconUrl(effect.icon),
      icon: effect.icon,
      description: effect.description,
    };
  }
  return effects;
}

/** What a player needs to build a champion: its stat focus and recommended relics. */
export interface ChampionBuild {
  focus: { attack: string | null; defense: string | null };
  effects: Record<string, EffectInfo>;
  relics: RecommendedRelic[];
}

/** The stat focus and relics of one champion; empty when the source has none. */
export async function getChampionBuild(championId: number): Promise<ChampionBuild> {
  const [stored, [extra], effectRows] = await Promise.all([
    db()
      .select({
        sourceId: relics.sourceId,
        name: relics.name,
        image: relics.image,
        relicType: relics.relicType,
        striker: relics.striker,
        innate: relics.innate,
        abilities: relics.abilities,
        attributes: relics.attributes,
        picks: championRelics.picks,
      })
      .from(championRelics)
      .innerJoin(relics, eq(relics.id, championRelics.relicId))
      .where(eq(championRelics.championId, championId))
      .orderBy(asc(championRelics.position)),
    db()
      .select({ attack: championStats.focusAttack, defense: championStats.focusDefense })
      .from(championStats)
      .where(eq(championStats.championId, championId))
      .limit(1),
    db()
      .select()
      .from(gameEffects)
      .where(inArray(gameEffects.kind, ["focus", "relic-attribute"])),
  ]);
  const focus = { attack: extra?.attack ?? null, defense: extra?.defense ?? null };
  return {
    focus,
    effects: focusEffects(effectRows, focus),
    relics: recommendedRelics(stored, relicAttributeMap(effectRows)),
  };
}

/** One champion with its tags, abilities, stats and relics, or null when the slug is unknown. */
export async function getChampionDetail(slug: string): Promise<ChampionDetail | null> {
  const [row] = await db()
    .select({
      id: champions.id,
      slug: champions.slug,
      name: champions.name,
      championClass: champions.championClass,
      maxRarity: champions.maxRarity,
      sourceUrl: champions.sourceUrl,
      imageUrl: champions.imageUrl,
      tags: champions.tags,
      abilities: champions.abilities,
      ascendable: champions.ascendable,
      usageMechanics: champions.usageMechanics,
      usageAttacker: champions.usageAttacker,
      usageDefender: champions.usageDefender,
    })
    .from(champions)
    .where(eq(champions.slug, slug))
    .limit(1);
  if (!row) return null;

  const [allStats, recommended, storedSynergies, focusRow, effectRows] = await Promise.all([
    db()
      .select({ championId: championStats.championId, ...STAT_FIELDS })
      .from(championStats),
    db()
      .select({
        sourceId: relics.sourceId,
        name: relics.name,
        image: relics.image,
        relicType: relics.relicType,
        striker: relics.striker,
        innate: relics.innate,
        abilities: relics.abilities,
        attributes: relics.attributes,
        picks: championRelics.picks,
      })
      .from(championRelics)
      .innerJoin(relics, eq(relics.id, championRelics.relicId))
      .where(eq(championRelics.championId, row.id))
      .orderBy(asc(championRelics.position)),
    db()
      .select({
        name: championSynergies.name,
        description: championSynergies.description,
        partners: championSynergies.partners,
      })
      .from(championSynergies)
      .where(eq(championSynergies.championId, row.id))
      .orderBy(asc(championSynergies.position), asc(championSynergies.sourceId)),
    db()
      .select({
        attack: championStats.focusAttack,
        defense: championStats.focusDefense,
        howToPlay: championStats.howToPlay,
        kit: championStats.kit,
        hits: championStats.hits,
      })
      .from(championStats)
      .where(eq(championStats.championId, row.id))
      .limit(1),
    db().select().from(gameEffects),
  ]);
  const partnerNames = [...new Set(storedSynergies.flatMap((synergy) => synergy.partners))];
  const partnerRows =
    partnerNames.length > 0
      ? await db()
          .select({
            slug: champions.slug,
            name: champions.name,
            championClass: champions.championClass,
            imageUrl: champions.imageUrl,
          })
          .from(champions)
          .where(inArray(champions.name, partnerNames))
      : [];
  const partnerByName = new Map(partnerRows.map((partner) => [partner.name, partner]));
  const synergies: ChampionSynergy[] = storedSynergies.map((synergy) => ({
    ...synergy,
    partners: synergy.partners.map((name) => {
      const found = partnerByName.get(name);
      return found
        ? {
            name,
            championClass: found.championClass,
            portraitUrl: championPortraitUrl(found.slug),
            imageUrl: found.imageUrl,
          }
        : { name };
    }),
  }));
  const relicAttributes = relicAttributeMap(effectRows);
  const wanted = new Set(row.abilities);
  const extra = focusRow[0];
  const focus = { attack: extra?.attack ?? null, defense: extra?.defense ?? null };
  const effects: Record<string, EffectInfo> = focusEffects(effectRows, focus);
  for (const effect of effectRows) {
    if (effect.kind === "focus" || effect.kind === "relic-attribute") continue;
    if (!wanted.has(effect.name)) continue;
    effects[effect.name] = {
      iconUrl: effectIconUrl(effect.icon),
      icon: effect.icon,
      description: effect.description,
    };
  }
  const { id, ...champion } = row;
  const kit = extra?.kit ? await kitView(extra.kit) : null;
  return {
    ...champion,
    championId: id,
    kit,
    stats: statRows(allStats, id).map((stat) => ({ ...stat, iconUrl: effectIconUrl(stat.icon) })),
    effects,
    relics: recommendedRelics(recommended, relicAttributes),
    focus,
    howToPlay: extra?.howToPlay ?? null,
    hits: extra?.hits ?? null,
    synergies,
  };
}

/**
 * Champions matching the filters, with counts per class for the chips. The search is the one every
 * champion search uses (punctuation, spaces and accents ignored, best matches first); the whole
 * catalog is a few hundred rows, so it runs here and not in SQL.
 */
export async function getCatalog(filters: CatalogFilters): Promise<CatalogPage> {
  const all: CatalogChampion[] = await db()
    .select({
      slug: champions.slug,
      name: champions.name,
      championClass: champions.championClass,
      maxRarity: champions.maxRarity,
      sourceUrl: champions.sourceUrl,
      imageUrl: champions.imageUrl,
      maxPrestige: championPrestige.maxPrestige,
    })
    .from(champions)
    .leftJoin(championPrestige, eq(championPrestige.championId, champions.id))
    .orderBy(asc(champions.name));

  const found = filters.query ? searchByName(all, filters.query, (c) => c.name) : all;
  const counts: Partial<Record<ChampionClass, number>> = {};
  for (const champion of found) {
    counts[champion.championClass] = (counts[champion.championClass] ?? 0) + 1;
  }
  const shown = filters.championClass
    ? found.filter((champion) => champion.championClass === filters.championClass)
    : found;
  return { champions: shown, counts, total: found.length };
}

/** Tiles with icon URLs, and the champions the kit mentions with what a portrait chip needs. */
async function kitView(stored: KitStored): Promise<ChampionKitView> {
  const slugs = [...stored.strongMatchups, ...stored.strongCounters].map((ref) => ref.slug);
  const known =
    slugs.length > 0
      ? await db()
          .select({
            slug: champions.slug,
            name: champions.name,
            championClass: champions.championClass,
            imageUrl: champions.imageUrl,
          })
          .from(champions)
          .where(inArray(champions.slug, [...new Set(slugs)]))
      : [];
  const bySlug = new Map(known.map((row) => [row.slug, row]));
  const refs = (list: KitStored["strongMatchups"]): ChampionRefView[] =>
    list.flatMap((ref) => {
      const row = bySlug.get(ref.slug);
      return row ? [{ ...row, portraitUrl: championPortraitUrl(row.slug) }] : [];
    });
  const tiles = (list: KitTile[]): KitTileView[] =>
    list.map(({ icon, ...tile }) => ({ ...tile, iconUrl: effectIconUrl(icon) }));
  return {
    blocks: stored.blocks,
    abilities: tiles(stored.abilities),
    immunities: tiles(stored.immunities),
    reacts: tiles(stored.reacts),
    counterAbilities: tiles(stored.counterAbilities),
    strongMatchups: refs(stored.strongMatchups),
    strongCounters: refs(stored.strongCounters),
  };
}
