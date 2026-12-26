import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  integer,
  pgEnum,
  pgTable,
  smallint,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

/** The six champion classes, in the game's order. */
export const championClasses = ["cosmic", "tech", "mutant", "skill", "science", "mystic"] as const;
export type ChampionClass = (typeof championClasses)[number];

export const championClass = pgEnum("champion_class", championClasses);

/**
 * Playable champions. Imported from community sources by `@mcoc/game-data`;
 * each row keeps the source record it came from, for attribution and updates.
 */
export const champions = pgTable(
  "champions",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    slug: text().notNull(),
    name: text().notNull(),
    championClass: championClass().notNull(),
    /** Highest rarity the champion is available at (6 or 7 stars). */
    maxRarity: smallint(),
    source: text().notNull(),
    sourceId: text().notNull(),
    sourceUrl: text().notNull(),
    /** Portrait URL from the source (Kabam art hosted by the wiki); null when the source has none. */
    imageUrl: text(),
    /** Whether the champion can be ascended (wiki infobox flag); null when the source does not say. */
    ascendable: boolean(),
    /** Source tags: alignment, size, playstyle, affiliations, origin. */
    tags: text()
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    /** Source ability categories: abilities, immunities, resistances. */
    abilities: text()
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    /** Wiki "Mechanics" text: what the champion's kit does. Plain text, null when the page has none. */
    usageMechanics: text(),
    /** Wiki "Attacker Summary": how to use the champion on attack. Bullet lines start with "* ". */
    usageAttacker: text(),
    /** Wiki "Defender Summary": what the champion does on defense. Bullet lines start with "* ". */
    usageDefender: text(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("champions_slug_unique").on(table.slug),
    uniqueIndex("champions_source_unique").on(table.source, table.sourceId),
    check("champions_max_rarity_range", sql`${table.maxRarity} between 1 and 7`),
  ],
);

export type Champion = typeof champions.$inferSelect;
export type NewChampion = typeof champions.$inferInsert;
