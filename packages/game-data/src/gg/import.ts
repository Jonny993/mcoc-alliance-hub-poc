import type { Database } from "@mcoc/db";
import {
  championRelics,
  championStats,
  championSynergies,
  gameEffects,
  champions,
  relics,
} from "@mcoc/db/schema";
import { eq, inArray, sql } from "drizzle-orm";

import type { GgData } from "./parse";

/** The source spells a few names differently from the wiki. */
const SLUG_ALIASES: Record<string, string> = {
  aegon: "gon",
  kang: "kang-the-conqueror",
  hobgoblin: "hobgoblin-phil-urich",
  "spider-woman": "spider-woman-jessica-drew",
  maestro: "maestro-cosmic",
};

export interface GgImportResult {
  stats: number;
  relics: number;
  championRelics: number;
  synergies: number;
  filled: number;
  unmatched: string[];
}

/**
 * Writes stats, relics and the recommended relics of every champion the catalog already has,
 * and sets tags and abilities wherever the source lists them (the wiki's stay for the rest).
 * Never deletes champions.
 */
export async function importGgData(db: Database, data: GgData): Promise<GgImportResult> {
  const catalog = await db
    .select({
      id: champions.id,
      slug: champions.slug,
      tags: champions.tags,
      abilities: champions.abilities,
    })
    .from(champions);
  const bySlug = new Map(catalog.map((row) => [row.slug, row]));
  const find = (slug: string) => bySlug.get(SLUG_ALIASES[slug] ?? slug);
  const unmatched = new Set<string>();

  // Champions the kit points to are given by the slug of the catalog, through the same aliases.
  const resolved = (list: { name: string; slug: string }[]) =>
    list.flatMap(({ name, slug }) => {
      const champion = find(slug);
      return champion ? [{ name, slug: champion.slug }] : [];
    });
  const statRows = data.stats.flatMap(({ slug, kit, ...stats }) => {
    const champion = find(slug);
    if (!champion) {
      unmatched.add(slug);
      return [];
    }
    const withKit = kit
      ? {
          ...kit,
          strongMatchups: resolved(kit.strongMatchups),
          strongCounters: resolved(kit.strongCounters),
        }
      : null;
    return [{ championId: champion.id, kit: withKit, ...stats }];
  });
  // Several source rows can point at one champion (class variants): the last one wins.
  const uniqueStats = [...new Map(statRows.map((row) => [row.championId, row])).values()];

  let statCount = 0;
  for (let i = 0; i < uniqueStats.length; i += 100) {
    const batch = uniqueStats.slice(i, i + 100);
    await db
      .insert(championStats)
      .values(batch)
      .onConflictDoUpdate({
        target: championStats.championId,
        set: {
          attack: sql`excluded.attack`,
          health: sql`excluded.health`,
          critRate: sql`excluded.crit_rate`,
          critDamage: sql`excluded.crit_damage`,
          armor: sql`excluded.armor`,
          block: sql`excluded.block`,
          critResist: sql`excluded.crit_resist`,
          physicalResist: sql`excluded.physical_resist`,
          energyResist: sql`excluded.energy_resist`,
          tower: sql`excluded.tower`,
          kit: sql`excluded.kit`,
          howToPlay: sql`excluded.how_to_play`,
          hits: sql`excluded.hits`,
          focusAttack: sql`excluded.focus_attack`,
          focusDefense: sql`excluded.focus_defense`,
          updatedAt: sql`now()`,
        },
      });
    statCount += batch.length;
  }

  if (data.relics.length > 0) {
    await db
      .insert(relics)
      .values(data.relics)
      .onConflictDoUpdate({
        target: relics.sourceId,
        set: {
          name: sql`excluded.name`,
          image: sql`excluded.image`,
          relicType: sql`excluded.relic_type`,
          championClass: sql`excluded.champion_class`,
          striker: sql`excluded.striker`,
          innate: sql`excluded.innate`,
          abilities: sql`excluded.abilities`,
          attributes: sql`excluded.attributes`,
          rarities: sql`excluded.rarities`,
          releaseDate: sql`excluded.release_date`,
          prestige: sql`excluded.prestige`,
          updatedAt: sql`now()`,
        },
      });
  }
  const relicIds = new Map(
    (await db.select({ id: relics.id, sourceId: relics.sourceId }).from(relics)).map((row) => [
      row.sourceId,
      row.id,
    ]),
  );

  const links = data.championRelics.flatMap((entry) => {
    const champion = find(entry.slug);
    if (!champion) return [];
    return entry.relicSourceIds.flatMap((sourceId, position) => {
      const relicId = relicIds.get(sourceId);
      return relicId === undefined
        ? []
        : [
            {
              championId: champion.id,
              relicId,
              position,
              picks: entry.picks[position] ?? [],
            },
          ];
    });
  });
  const linkedChampions = [...new Set(links.map((row) => row.championId))];
  if (links.length > 0) {
    // Replace the recommendations of the champions the source covers, in one atomic batch.
    await db.batch([
      db.delete(championRelics).where(inArray(championRelics.championId, linkedChampions)),
      db.insert(championRelics).values(links),
    ]);
  }

  // Synergies: replace the rows of every champion the source covers, in one atomic batch.
  const synergyRows = data.synergies.flatMap(({ slug, ...rest }) => {
    const champion = find(slug);
    return champion ? [{ championId: champion.id, ...rest }] : [];
  });
  // A champion can list the same synergy twice for different partners; the key keeps both.
  const synergyChampions = [...new Set(synergyRows.map((row) => row.championId))];
  if (synergyRows.length > 0) {
    const inserts = [];
    for (let i = 0; i < synergyRows.length; i += 1000) {
      inserts.push(db.insert(championSynergies).values(synergyRows.slice(i, i + 1000)));
    }
    await db.batch([
      db.delete(championSynergies).where(inArray(championSynergies.championId, synergyChampions)),
      ...inserts,
    ]);
  }

  if (data.effects.length > 0) {
    await db
      .insert(gameEffects)
      .values(data.effects)
      .onConflictDoUpdate({
        target: [gameEffects.kind, gameEffects.name],
        set: { icon: sql`excluded.icon`, description: sql`excluded.description` },
      });
  }

  // The source comes first: where it lists tags or abilities for a champion they replace the wiki's
  // (the wiki import runs just before and only fills what this one does not have).
  let filled = 0;
  for (const kit of data.kits) {
    const champion = find(kit.slug);
    if (!champion) continue;
    const tags = kit.tags.length > 0 ? kit.tags : null;
    const abilities = kit.abilities.length > 0 ? kit.abilities : null;
    if (!tags && !abilities) continue;
    await db
      .update(champions)
      .set({ ...(tags ? { tags } : {}), ...(abilities ? { abilities } : {}) })
      .where(eq(champions.id, champion.id));
    filled += 1;
  }

  return {
    stats: statCount,
    relics: data.relics.length,
    championRelics: linkedChampions.length,
    synergies: synergyRows.length,
    filled,
    unmatched: [...unmatched].sort(),
  };
}
