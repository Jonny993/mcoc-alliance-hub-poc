import type { Database } from "@mcoc/db";
import { championPrestige, champions, prestigeShared } from "@mcoc/db/schema";
import { eq, sql } from "drizzle-orm";

import type { CatalogEntry } from "./match";
import type { PrestigeChampion, PrestigeShared } from "./types";

export const SHARED_KEY = "shared";

export async function loadCatalog(db: Database): Promise<CatalogEntry[]> {
  return db.select({ id: champions.id, name: champions.name }).from(champions);
}

/** Entity tags of the files already stored, by source id. */
export async function loadEtags(db: Database): Promise<Map<string, string | null>> {
  const rows = await db
    .select({ sourceId: championPrestige.sourceId, etag: championPrestige.etag })
    .from(championPrestige);
  return new Map(rows.map((row) => [row.sourceId, row.etag]));
}

export async function saveShared(db: Database, data: PrestigeShared): Promise<void> {
  await db
    .insert(prestigeShared)
    .values({ key: SHARED_KEY, data })
    .onConflictDoUpdate({
      target: prestigeShared.key,
      set: { data: sql`excluded.data`, fetchedAt: sql`now()` },
    });
}

export async function saveChampion(
  db: Database,
  championId: number,
  sourceId: string,
  etag: string | null,
  data: PrestigeChampion,
): Promise<void> {
  await db
    .insert(championPrestige)
    .values({ championId, sourceId, etag, data })
    .onConflictDoUpdate({
      target: championPrestige.championId,
      set: { sourceId, etag, data, fetchedAt: sql`now()` },
    });
}

export async function loadShared(db: Database): Promise<PrestigeShared | null> {
  const [row] = await db.select().from(prestigeShared).where(eq(prestigeShared.key, SHARED_KEY));
  return row ? (row.data as PrestigeShared) : null;
}
