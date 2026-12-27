import "server-only";

import {
  championRelics,
  champions,
  gameEffects,
  relics,
  type RelicEffect,
  type RelicPrestige,
} from "@mcoc/db/schema";
import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { unstable_cache } from "next/cache";

import { championPortraitUrl, effectIconUrl } from "@/lib/assets";
import { db } from "@/lib/db";
import type { ChampionRefView } from "@/features/catalog/queries";

import { relicBoosts, type RelicBoost, type RelicSummary } from "./filters";

/** Name and icon of the effects in a column, without their texts. */
const boostsOf = (column: typeof relics.abilities | typeof relics.attributes) =>
  sql<RelicBoost[]>`coalesce((
    select jsonb_agg(jsonb_build_object('name', effect ->> 'name', 'icon', effect ->> 'icon') order by place)
    from jsonb_array_elements(${column}) with ordinality as list(effect, place)
  ), '[]'::jsonb)`;

/** The whole list without the texts: a few KB, enough to filter, sort and count. */
async function readRelics(): Promise<RelicSummary[]> {
  const rows = await db()
    .select({
      sourceId: relics.sourceId,
      name: relics.name,
      image: relics.image,
      relicType: relics.relicType,
      championClass: relics.championClass,
      abilities: boostsOf(relics.abilities),
      attributes: boostsOf(relics.attributes),
      // How many champions each effect is recommended for, by name.
      picked: sql<Record<string, number>>`coalesce((
        select jsonb_object_agg(name, times) from (
          select pick as name, count(*)::int as times
          from ${championRelics}, jsonb_array_elements_text(to_jsonb(${championRelics.picks})) as pick
          where ${championRelics.relicId} = ${relics.id}
          group by pick
        ) as counts
      ), '{}'::jsonb)`,
      rarities: relics.rarities,
      releaseDate: relics.releaseDate,
      // Stored lowest first: the last one is the highest rarity and rank.
      topPrestige: sql<number | null>`(${relics.prestige} -> -1 ->> 'value')::int`,
      champions: sql<number>`(
        select count(*)::int from ${championRelics} where ${championRelics.relicId} = ${relics.id}
      )`,
    })
    .from(relics)
    .orderBy(asc(relics.name));
  // An empty table is a missing import, not something to remember for an hour.
  if (rows.length === 0) throw new Error("no relics imported");
  return rows.map(({ attributes, picked, ...relic }) => ({
    ...relic,
    boosts: relicBoosts({ ...relic, attributes }, (name) => picked[name] ?? 0),
  }));
}

const cachedRelics = unstable_cache(readRelics, ["relics-list-v2"], { revalidate: 3600 });

/**
 * Every relic. The data changes once a week, so the deployed app reads it from the database at
 * most once an hour. A local run always reads it, to show an import at once.
 */
export function getRelics(): Promise<RelicSummary[]> {
  return process.env.VERCEL ? cachedRelics() : readRelics();
}

export interface RelicEffectView {
  name: string;
  description: string;
  /** The source's icon name, which picks the colour of a stat. */
  icon: string | null;
  iconUrl: string | undefined;
  /** On how many of the recommended champions it is the one to pick. */
  picked: number;
}

export interface RelicDetail {
  sourceId: number;
  striker: string | null;
  innate: RelicEffectView | null;
  abilities: RelicEffectView[];
  attributes: RelicEffectView[];
  /**
   * Attributes picked on recommended champions that are not among the relic's own. Name and icon
   * only: the source has attributes with the same name and different values.
   */
  otherAttributes: Omit<RelicEffectView, "description">[];
  /** The recommended champions that come with a pick: what the `picked` counts are out of. */
  pickers: number;
  prestige: RelicPrestige[];
  /** Champions the relic is the first choice for, then those it is an alternative for. */
  bestFor: ChampionRefView[];
  alsoFor: ChampionRefView[];
}

/** The texts, the prestige and the champions of one relic; null when it does not exist. */
export async function getRelicDetail(sourceId: number): Promise<RelicDetail | null> {
  const [[row], links] = await Promise.all([
    db()
      .select({
        striker: relics.striker,
        innate: relics.innate,
        abilities: relics.abilities,
        attributes: relics.attributes,
        prestige: relics.prestige,
      })
      .from(relics)
      .where(eq(relics.sourceId, sourceId))
      .limit(1),
    db()
      .select({
        slug: champions.slug,
        name: champions.name,
        championClass: champions.championClass,
        imageUrl: champions.imageUrl,
        position: championRelics.position,
        picks: championRelics.picks,
      })
      .from(championRelics)
      .innerJoin(relics, eq(relics.id, championRelics.relicId))
      .innerJoin(champions, eq(champions.id, championRelics.championId))
      .where(eq(relics.sourceId, sourceId))
      .orderBy(asc(champions.name)),
  ]);
  if (!row) return null;

  const counts = new Map<string, number>();
  for (const name of links.flatMap((link) => link.picks)) {
    counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  const view = (effect: RelicEffect): RelicEffectView => ({
    name: effect.name,
    description: effect.description,
    icon: effect.icon || null,
    iconUrl: effect.icon ? effectIconUrl(effect.icon) : undefined,
    picked: counts.get(effect.name) ?? 0,
  });

  const own = new Set([...row.abilities, ...row.attributes].map((effect) => effect.name));
  const others = [...counts.keys()].filter((name) => !own.has(name));
  const otherRows =
    others.length > 0
      ? await db()
          .select({ name: gameEffects.name, icon: gameEffects.icon })
          .from(gameEffects)
          .where(and(eq(gameEffects.kind, "relic-attribute"), inArray(gameEffects.name, others)))
      : [];
  const champion = ({ slug, name, championClass, imageUrl }: (typeof links)[number]) => ({
    slug,
    name,
    championClass,
    imageUrl,
    portraitUrl: championPortraitUrl(slug),
  });

  return {
    sourceId,
    striker: row.striker,
    innate: row.innate ? view(row.innate) : null,
    abilities: row.abilities.map(view),
    attributes: row.attributes.map(view),
    otherAttributes: otherRows
      .map(({ name, icon }) => ({
        name,
        icon,
        iconUrl: effectIconUrl(icon),
        picked: counts.get(name) ?? 0,
      }))
      .sort((a, b) => b.picked - a.picked || a.name.localeCompare(b.name)),
    pickers: links.filter((link) => link.picks.length > 0).length,
    prestige: row.prestige,
    bestFor: links.filter((link) => link.position === 0).map(champion),
    alsoFor: links.filter((link) => link.position > 0).map(champion),
  };
}
