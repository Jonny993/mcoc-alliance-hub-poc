import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  pgTable,
  smallint,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

import { allianceMembers } from "./alliance";
import { champions } from "./catalog";

/** Star levels a champion can be owned at. */
export const MIN_STARS = 1;
export const MAX_STARS = 7;
export const MIN_RANK = 1;
export const MAX_RANK = 6;
/**
 * Ascension level 0 means "not ascended". This is only the widest value the database accepts, with
 * room for levels the game has not added yet; the current limit per rarity is set in Game settings.
 */
export const MAX_ASCENSION = 9;
export const MAX_SIGNATURE = 200;

/**
 * Champions a member owns. One entry per member, champion and star level: the same champion at
 * another star level is a separate entry. "Awakened" is not stored: in the game it is the same as
 * a signature level above 0.
 *
 * The roster belongs to the member (`memberId`), not to an account, so it survives linking or
 * unlinking an account. It is removed together with its member.
 */
export const rosterEntries = pgTable(
  "roster_entries",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    memberId: integer()
      .notNull()
      .references(() => allianceMembers.id, { onDelete: "cascade" }),
    championId: integer()
      .notNull()
      .references(() => champions.id, { onDelete: "cascade" }),
    stars: smallint().notNull(),
    rank: smallint().notNull(),
    signature: smallint().notNull().default(0),
    ascension: smallint().notNull().default(0),
    /**
     * True when the rank (or signature) was not read from a screenshot or typed by the member but
     * guessed by an import, so it still needs to be checked. Saving the entry by hand clears both.
     */
    rankEstimated: boolean().notNull().default(false),
    signatureEstimated: boolean().notNull().default(false),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("roster_entries_unique").on(table.memberId, table.championId, table.stars),
    index("roster_entries_champion_idx").on(table.championId),
    check(
      "roster_entries_stars_range",
      sql`${table.stars} between ${sql.raw(String(MIN_STARS))} and ${sql.raw(String(MAX_STARS))}`,
    ),
    check(
      "roster_entries_rank_range",
      sql`${table.rank} between ${sql.raw(String(MIN_RANK))} and ${sql.raw(String(MAX_RANK))}`,
    ),
    check(
      "roster_entries_signature_range",
      sql`${table.signature} between 0 and ${sql.raw(String(MAX_SIGNATURE))}`,
    ),
    check(
      "roster_entries_ascension_range",
      sql`${table.ascension} between 0 and ${sql.raw(String(MAX_ASCENSION))}`,
    ),
  ],
);

export type RosterEntry = typeof rosterEntries.$inferSelect;
export type NewRosterEntry = typeof rosterEntries.$inferInsert;
