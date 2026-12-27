import { sql } from "drizzle-orm";
import {
  check,
  date,
  integer,
  pgEnum,
  pgTable,
  smallint,
  text,
  uniqueIndex,
} from "drizzle-orm/pg-core";

import { DEFAULT_ATTACKERS_PER_MEMBER, globalSide, seasonKind } from "./war";

/** Where the dates of a period come from. A sync never overwrites what was typed by hand. */
export const periodSources = ["kabam", "estimated", "manual"] as const;
export const periodSource = pgEnum("period_source", periodSources);

/**
 * A season or off season of the game, the same for every alliance. The hub admin and the daily
 * calendar sync write it; each alliance's `seasons` row with the same number and kind follows it.
 */
export const gamePeriods = pgTable(
  "game_periods",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    /** Season number. An off season carries the number of the season it follows. */
    number: integer().notNull(),
    kind: seasonKind().notNull(),
    /** Empty for a period played before the calendar, which opens nothing. */
    startsOn: date(),
    /** The day the next period starts. */
    endsOn: date(),
    attackersPerMember: smallint().notNull().default(DEFAULT_ATTACKERS_PER_MEMBER),
    source: periodSource().notNull().default("manual"),
    /** The announcement the dates were read from. */
    sourceUrl: text().notNull().default(""),
  },
  (table) => [
    uniqueIndex("game_periods_unique").on(table.number, table.kind),
    check("game_periods_attackers_range", sql`${table.attackersPerMember} between 1 and 5`),
  ],
);

/** The buff sets Kabam applies in a period, one for attack and one for defense. */
export const gameGlobals = pgTable(
  "game_globals",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    periodId: integer()
      .notNull()
      .references(() => gamePeriods.id, { onDelete: "cascade" }),
    side: globalSide().notNull(),
    name: text().notNull(),
    tag: text().notNull().default(""),
    championIds: integer()
      .array()
      .notNull()
      .default(sql`'{}'::integer[]`),
    lines: text()
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
  },
  (table) => [uniqueIndex("game_globals_unique").on(table.periodId, table.side)],
);

/** What a tier fixes in a period: its fixed bans and the champions immune to bans. */
export const gameTierSettings = pgTable(
  "game_tier_settings",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    periodId: integer()
      .notNull()
      .references(() => gamePeriods.id, { onDelete: "cascade" }),
    tier: smallint().notNull(),
    fixedBanIds: integer()
      .array()
      .notNull()
      .default(sql`'{}'::integer[]`),
    immuneIds: integer()
      .array()
      .notNull()
      .default(sql`'{}'::integer[]`),
  },
  (table) => [
    uniqueIndex("game_tier_settings_unique").on(table.periodId, table.tier),
    check("game_tier_settings_tier_range", sql`${table.tier} between 1 and 3`),
  ],
);

export type GamePeriod = typeof gamePeriods.$inferSelect;
