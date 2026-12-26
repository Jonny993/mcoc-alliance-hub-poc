import { type Database } from "@mcoc/db";
import { champions } from "@mcoc/db/schema";
import { sql } from "drizzle-orm";

import type { ChampionRecord } from "./wiki/champions";

/**
 * Inserts new champions and updates existing ones, matched by their source record.
 * Champions missing from the source are kept: rosters may still reference them.
 */
export async function upsertChampions(db: Database, records: ChampionRecord[]): Promise<number> {
  if (records.length === 0) return 0;
  const rows = await db
    .insert(champions)
    .values(records)
    .onConflictDoUpdate({
      target: [champions.source, champions.sourceId],
      set: {
        slug: sql`excluded.slug`,
        name: sql`excluded.name`,
        championClass: sql`excluded.champion_class`,
        maxRarity: sql`excluded.max_rarity`,
        sourceUrl: sql`excluded.source_url`,
        imageUrl: sql`excluded.image_url`,
        ascendable: sql`excluded.ascendable`,
        tags: sql`excluded.tags`,
        abilities: sql`excluded.abilities`,
        usageMechanics: sql`excluded.usage_mechanics`,
        usageAttacker: sql`excluded.usage_attacker`,
        usageDefender: sql`excluded.usage_defender`,
        updatedAt: sql`now()`,
      },
    })
    .returning({ id: champions.id });
  return rows.length;
}
