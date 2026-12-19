import { sql } from "drizzle-orm";
import {
  check,
  date,
  index,
  integer,
  pgEnum,
  pgTable,
  smallint,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

import { allianceMembers, alliances } from "./alliance";
import { champions } from "./catalog";

/** Nodes on the classic war map. */
export const WAR_NODE_COUNT = 50;
/** Defenders one member places in each battlegroup defense. */
export const DEFENDERS_PER_MEMBER = 5;
/** Wars a season has unless Kabam changes it. */
export const DEFAULT_PLANNED_WARS = 12;

/**
 * An off season is the stretch of wars played between the end of a season and the war before the
 * next one starts. It does not count for the rating but shares the globals of the season it follows.
 */
export const seasonKinds = ["season", "off_season"] as const;
export type SeasonKind = (typeof seasonKinds)[number];
export const seasonKind = pgEnum("season_kind", seasonKinds);

/**
 * A war season of the alliance, the same for its three battlegroups. Only one is open at a time:
 * starting the next one closes the open one. The defense and the globals belong to the season (an
 * off season has its own, copied from the previous one when it starts).
 */
export const seasons = pgTable(
  "seasons",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    allianceId: integer()
      .notNull()
      .references(() => alliances.id, { onDelete: "cascade" }),
    /** Season number (72). An off season carries the number of the season it follows. */
    number: integer().notNull(),
    kind: seasonKind().notNull().default("season"),
    startsOn: date(),
    endsOn: date(),
    plannedWars: smallint().notNull().default(DEFAULT_PLANNED_WARS),
    /** Tier the alliance plays in now: decides which node list the defense shows (1 to 3). */
    currentTier: smallint().notNull().default(1),
    /** Set when the next season starts; empty while the season is open. */
    closedAt: timestamp({ withTimezone: true }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("seasons_unique").on(table.allianceId, table.number, table.kind),
    uniqueIndex("seasons_one_open")
      .on(table.allianceId)
      .where(sql`${table.closedAt} is null`),
    index("seasons_alliance_idx").on(table.allianceId),
    check("seasons_tier_range", sql`${table.currentTier} between 1 and 3`),
    check("seasons_planned_wars_range", sql`${table.plannedWars} between 1 and 60`),
  ],
);

/** A defender on a node of one battlegroup's map: whose champion it is, and at which stars. */
export const seasonDefenders = pgTable(
  "season_defenders",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    seasonId: integer()
      .notNull()
      .references(() => seasons.id, { onDelete: "cascade" }),
    battlegroup: smallint().notNull(),
    node: smallint().notNull(),
    memberId: integer()
      .notNull()
      .references(() => allianceMembers.id, { onDelete: "cascade" }),
    championId: integer()
      .notNull()
      .references(() => champions.id, { onDelete: "cascade" }),
    stars: smallint().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("season_defenders_node_unique").on(table.seasonId, table.battlegroup, table.node),
    index("season_defenders_member_idx").on(table.seasonId, table.memberId),
    check("season_defenders_battlegroup_range", sql`${table.battlegroup} between 1 and 3`),
    check(
      "season_defenders_node_range",
      sql`${table.node} between 1 and ${sql.raw(String(WAR_NODE_COUNT))}`,
    ),
  ],
);

export const globalSides = ["attack", "defense"] as const;
export type GlobalSide = (typeof globalSides)[number];
export const globalSide = pgEnum("global_side", globalSides);

/**
 * The buff set Kabam applies to a season, one for attack and one for defense. It applies to the
 * champions that carry its tag (a defender tag for the defense set, an attacker tag for the attack
 * set). Informational: the app shows it, it does not compute with it.
 */
export const seasonGlobals = pgTable(
  "season_globals",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    seasonId: integer()
      .notNull()
      .references(() => seasons.id, { onDelete: "cascade" }),
    side: globalSide().notNull(),
    /** Name as printed, such as "Genesis (2026) - 3". */
    name: text().notNull(),
    /** Optional champion tag the set applies to, as in `champions.tags`. */
    tag: text().notNull().default(""),
    /** Champions the set applies to by choice: Kabam's season tags are not in the wiki import. */
    championIds: integer()
      .array()
      .notNull()
      .default(sql`'{}'::integer[]`),
    /** Effect lines as printed: the first is the node-like effect, the rest the stat bonuses. */
    lines: text()
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
  },
  (table) => [uniqueIndex("season_globals_unique").on(table.seasonId, table.side)],
);

export type Season = typeof seasons.$inferSelect;
export type NewSeason = typeof seasons.$inferInsert;
export type SeasonDefender = typeof seasonDefenders.$inferSelect;
export type SeasonGlobal = typeof seasonGlobals.$inferSelect;
