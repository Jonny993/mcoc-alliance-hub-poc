import { integer, jsonb, pgTable, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";

import { champions } from "./catalog";

/**
 * Prestige data shared by every champion: rating modifiers, signature curves, rarity properties.
 * A single row (key `shared`), replaced by the weekly refresh. The JSON shape is `PrestigeShared`
 * of `@mcoc/game-data`.
 */
export const prestigeShared = pgTable("prestige_shared", {
  key: text().primaryKey(),
  data: jsonb().notNull(),
  fetchedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

/**
 * Prestige inputs of one champion, per rarity and rank. The JSON shape is `PrestigeChampion` of
 * `@mcoc/game-data`. Prestige itself is computed, never stored.
 */
export const championPrestige = pgTable(
  "champion_prestige",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    championId: integer()
      .notNull()
      .references(() => champions.id, { onDelete: "cascade" }),
    /** Identifier of the champion in the source, kept for updates. */
    sourceId: text().notNull(),
    /** Entity tag of the last download, so unchanged files are not downloaded again. */
    etag: text(),
    data: jsonb().notNull(),
    /** The best prestige this champion can reach, to sort the catalog; null until the next import. */
    maxPrestige: integer(),
    fetchedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("champion_prestige_champion_unique").on(table.championId),
    uniqueIndex("champion_prestige_source_unique").on(table.sourceId),
  ],
);

export type ChampionPrestige = typeof championPrestige.$inferSelect;
