import { sql } from "drizzle-orm";
import {
  boolean,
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
  primaryKey,
} from "drizzle-orm/pg-core";

import { allianceMembers, alliances } from "./alliance";
import { champions } from "./catalog";

/** Nodes on the classic war map. */
export const WAR_NODE_COUNT = 50;
/** Defenders one member places in each battlegroup defense. */
export const DEFENDERS_PER_MEMBER = 5;
/** Wars a season has unless Kabam changes it. */
export const DEFAULT_PLANNED_WARS = 12;
/** Different champions one member brings to an attack, unless the season says otherwise. */
export const DEFAULT_ATTACKERS_PER_MEMBER = 3;
/** Champions the opposing alliance can ban in one war. */
export const MAX_WAR_BANS = 5;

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
    /** Champions an attacker brings to a war: 3, or 2 in the seasons with alternative maps. */
    attackersPerMember: smallint().notNull().default(DEFAULT_ATTACKERS_PER_MEMBER),
    /** Tier the alliance plays in now: decides which node list the defense shows (1 to 3). */
    currentTier: smallint().notNull().default(1),
    /** Set when the next season starts; empty while the season is open. */
    closedAt: timestamp({ withTimezone: true }),
    /**
     * Matchmaking time of the last war opened from the calendar, so a deleted one is not opened
     * again.
     */
    autoWarAt: timestamp({ withTimezone: true }),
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
    check("seasons_attackers_range", sql`${table.attackersPerMember} between 1 and 5`),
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
 * Unused since the globals moved to `game_globals`, shared by all alliances.
 *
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

/**
 * Unused since the tier settings moved to `game_tier_settings`, shared by all alliances.
 *
 * What a tier fixes for a season: the champions banned for every war of that tier ("fixed bans",
 * the game calls them global banned attackers) and those immune to bans. Copied to the next season.
 */
export const seasonTierSettings = pgTable(
  "season_tier_settings",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    seasonId: integer()
      .notNull()
      .references(() => seasons.id, { onDelete: "cascade" }),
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
    uniqueIndex("season_tier_settings_unique").on(table.seasonId, table.tier),
    check("season_tier_settings_tier_range", sql`${table.tier} between 1 and 3`),
  ],
);

/** How a war ended for the alliance. */
export const WAR_RESULTS = ["won", "lost", "drawn"] as const;
export type WarResult = (typeof WAR_RESULTS)[number];

/** A war of a season: its tier, the opposing alliance and the champions that alliance banned. */
export const wars = pgTable(
  "wars",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    seasonId: integer()
      .notNull()
      .references(() => seasons.id, { onDelete: "cascade" }),
    /** Order in the season: "War 3" in a season, "Prep 3" in an off season. */
    number: smallint().notNull(),
    tier: smallint().notNull(),
    opponent: text().notNull().default(""),
    /** Tag of the opposing alliance; optional like its name. */
    opponentTag: text().notNull().default(""),
    /** Champions the opposing alliance banned for this war (up to {@link MAX_WAR_BANS}). */
    bannedIds: integer()
      .array()
      .notNull()
      .default(sql`'{}'::integer[]`),
    /** Null until somebody records it. */
    result: text().$type<WarResult>(),
    /**
     * Set when an officer reopened a war that the next one had closed. The latest war of the open
     * season is open without it; opening another war clears it.
     */
    reopenedAt: timestamp({ withTimezone: true }),
    /** When matchmaking opened for this war; empty for one outside the game's calendar. */
    matchmakingAt: timestamp({ withTimezone: true }),
    /** Set when an officer says the attack has started. */
    attackStartedAt: timestamp({ withTimezone: true }),
    /** Calculated from the calendar; an officer can correct it. */
    attackEndsAt: timestamp({ withTimezone: true }),
    /**
     * True once an officer typed the time left as the game shows it. Until then the end is only the
     * latest it can be, because finding the opponent takes a different time in every war.
     */
    attackEndsConfirmed: boolean().notNull().default(false),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check(
      "wars_result_values",
      sql`${table.result} in (${sql.raw(WAR_RESULTS.map((value) => `'${value}'`).join(", "))})`,
    ),
    uniqueIndex("wars_season_number_unique").on(table.seasonId, table.number),
    check("wars_tier_range", sql`${table.tier} between 1 and 3`),
    check(
      "wars_bans_limit",
      sql`cardinality(${table.bannedIds}) <= ${sql.raw(String(MAX_WAR_BANS))}`,
    ),
  ],
);

/**
 * Who is in which battlegroup in a war: a later move in the alliance does not change it. Database
 * triggers write the rows, when a war is opened and when somebody joins while it is in progress.
 */
export const warPlayers = pgTable(
  "war_players",
  {
    warId: integer()
      .notNull()
      .references(() => wars.id, { onDelete: "cascade" }),
    memberId: integer()
      .notNull()
      .references(() => allianceMembers.id, { onDelete: "cascade" }),
    battlegroup: smallint().notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.warId, table.memberId] }),
    check("war_players_battlegroup_range", sql`${table.battlegroup} between 1 and 3`),
  ],
);

/**
 * One node of one battlegroup's map in a war: the opposing defender, the attacker we plan (member,
 * champion and stars) and notes for whoever attacks. Deaths are in {@link warNodeDeaths}; the
 * `deaths` and `bonusesLost` columns here are unused.
 */
export const warNodes = pgTable(
  "war_nodes",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    warId: integer()
      .notNull()
      .references(() => wars.id, { onDelete: "cascade" }),
    battlegroup: smallint().notNull(),
    node: smallint().notNull(),
    defenderChampionId: integer().references(() => champions.id, { onDelete: "set null" }),
    attackerMemberId: integer().references(() => allianceMembers.id, { onDelete: "set null" }),
    attackerChampionId: integer().references(() => champions.id, { onDelete: "set null" }),
    attackerStars: smallint(),
    strategy: text().notNull().default(""),
    videoUrl: text().notNull().default(""),
    /** Times our attackers died on this node; null until recorded. */
    deaths: smallint(),
    /** All the bonuses of the node are lost (three deaths or more in the game). */
    bonusesLost: boolean().notNull().default(false),
  },
  (table) => [
    uniqueIndex("war_nodes_unique").on(table.warId, table.battlegroup, table.node),
    index("war_nodes_attacker_idx").on(table.warId, table.attackerMemberId),
    check("war_nodes_battlegroup_range", sql`${table.battlegroup} between 1 and 3`),
    check(
      "war_nodes_node_range",
      sql`${table.node} between 1 and ${sql.raw(String(WAR_NODE_COUNT))}`,
    ),
  ],
);

/** Times one of our champions died on a node of a war. A champion without deaths has no row. */
export const warNodeDeaths = pgTable(
  "war_node_deaths",
  {
    warNodeId: integer()
      .notNull()
      .references(() => warNodes.id, { onDelete: "cascade" }),
    championId: integer()
      .notNull()
      .references(() => champions.id, { onDelete: "cascade" }),
    deaths: smallint().notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.warNodeId, table.championId] }),
    check("war_node_deaths_positive", sql`${table.deaths} > 0`),
  ],
);

/**
 * Champions a member brings to a war, whether or not they fight with them (one may come only for
 * its synergy). Champions assigned to a node are part of the team without a row here.
 */
export const warTeamChampions = pgTable(
  "war_team_champions",
  {
    warId: integer()
      .notNull()
      .references(() => wars.id, { onDelete: "cascade" }),
    memberId: integer()
      .notNull()
      .references(() => allianceMembers.id, { onDelete: "cascade" }),
    championId: integer()
      .notNull()
      .references(() => champions.id, { onDelete: "cascade" }),
  },
  (table) => [primaryKey({ columns: [table.warId, table.memberId, table.championId] })],
);

export type Season = typeof seasons.$inferSelect;
export type NewSeason = typeof seasons.$inferInsert;
export type SeasonDefender = typeof seasonDefenders.$inferSelect;
export type SeasonTierSettings = typeof seasonTierSettings.$inferSelect;
export type War = typeof wars.$inferSelect;
export type WarNode = typeof warNodes.$inferSelect;
export type SeasonGlobal = typeof seasonGlobals.$inferSelect;
