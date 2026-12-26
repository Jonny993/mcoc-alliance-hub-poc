import type { Database } from "@mcoc/db";
import { championRelics, championStats, champions, relics } from "@mcoc/db/schema";
import { and, eq, inArray, sql } from "drizzle-orm";

import type { GgData } from "./parse";

/** The source spells a few names differently from the wiki. */
const SLUG_ALIASES: Record<string, string> = {
  kang: "kang-the-conqueror",
  hobgoblin: "hobgoblin-phil-urich",
  "spider-woman": "spider-woman-jessica-drew",
  maestro: "maestro-cosmic",
};

export interface GgImportResult {
  stats: number;
  relics: number;
  championRelics: number;
  filled: number;
  unmatched: string[];
}

/**
 * Writes stats, relics and the recommended relics of every champion the catalog already has,
 * and fills tags and abilities only for champions the wiki left empty. Never deletes champions.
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

  const statRows = data.stats.flatMap(({ slug, ...stats }) => {
    const champion = find(slug);
    if (!champion) {
      unmatched.add(slug);
      return [];
    }
    return [{ championId: champion.id, ...stats }];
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
          relicType: sql`excluded.relic_type`,
          championClass: sql`excluded.champion_class`,
          striker: sql`excluded.striker`,
          innate: sql`excluded.innate`,
          abilities: sql`excluded.abilities`,
          attributes: sql`excluded.attributes`,
          rarities: sql`excluded.rarities`,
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
              picks: position === 0 ? entry.picks : [],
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

  let filled = 0;
  for (const kit of data.kits) {
    const champion = find(kit.slug);
    if (!champion) continue;
    const tags = champion.tags.length === 0 ? kit.tags : null;
    const abilities = champion.abilities.length === 0 ? kit.abilities : null;
    if (!(tags?.length || abilities?.length)) continue;
    await db
      .update(champions)
      .set({
        ...(tags?.length ? { tags } : {}),
        ...(abilities?.length ? { abilities } : {}),
      })
      .where(and(eq(champions.id, champion.id)));
    filled += 1;
  }

  return {
    stats: statCount,
    relics: data.relics.length,
    championRelics: linkedChampions.length,
    filled,
    unmatched: [...unmatched].sort(),
  };
}
