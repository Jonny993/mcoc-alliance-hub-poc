import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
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
/** Bans of the opposing alliance: two fixed ones (they depend on the tier) plus a few chosen. */
export const FIXED_BANS = 2;
export const MAX_EXTRA_BANS = 5;

/** An Alliance War the alliance is planning or has played. It owns the defense and the bans. */
export const wars = pgTable(
  "wars",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    allianceId: integer()
      .notNull()
      .references(() => alliances.id, { onDelete: "cascade" }),
    /** Tier of the war: decides the node list. */
    tier: smallint().notNull(),
    /** Optional label, such as the season or the opponent. */
    name: text(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("wars_alliance_idx").on(table.allianceId),
    check("wars_tier_range", sql`${table.tier} between 1 and 3`),
  ],
);

/** A defender on a node of one battlegroup's map: whose champion it is, and at which stars. */
export const warDefenders = pgTable(
  "war_defenders",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    warId: integer()
      .notNull()
      .references(() => wars.id, { onDelete: "cascade" }),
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
    uniqueIndex("war_defenders_node_unique").on(table.warId, table.battlegroup, table.node),
    index("war_defenders_member_idx").on(table.warId, table.memberId),
    check("war_defenders_battlegroup_range", sql`${table.battlegroup} between 1 and 3`),
    check(
      "war_defenders_node_range",
      sql`${table.node} between 1 and ${sql.raw(String(WAR_NODE_COUNT))}`,
    ),
  ],
);

/** A champion the opposing alliance banned: our players cannot use it in attack. */
export const warBans = pgTable(
  "war_bans",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    warId: integer()
      .notNull()
      .references(() => wars.id, { onDelete: "cascade" }),
    championId: integer()
      .notNull()
      .references(() => champions.id, { onDelete: "cascade" }),
    /** One of the two bans that always apply in the tier, as opposed to the ones chosen. */
    fixed: boolean().notNull().default(false),
  },
  (table) => [uniqueIndex("war_bans_unique").on(table.warId, table.championId)],
);

export type War = typeof wars.$inferSelect;
export type NewWar = typeof wars.$inferInsert;
export type WarDefender = typeof warDefenders.$inferSelect;
export type WarBan = typeof warBans.$inferSelect;

/** A named copy of a defense (all three battlegroups) that can be loaded into any war later. */
export const savedDefenses = pgTable(
  "saved_defenses",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    allianceId: integer()
      .notNull()
      .references(() => alliances.id, { onDelete: "cascade" }),
    name: text().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("saved_defenses_alliance_idx").on(table.allianceId)],
);

/** One defender of a saved defense: the same facts as `war_defenders`. */
export const savedDefenseNodes = pgTable(
  "saved_defense_nodes",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    savedDefenseId: integer()
      .notNull()
      .references(() => savedDefenses.id, { onDelete: "cascade" }),
    battlegroup: smallint().notNull(),
    node: smallint().notNull(),
    memberId: integer()
      .notNull()
      .references(() => allianceMembers.id, { onDelete: "cascade" }),
    championId: integer()
      .notNull()
      .references(() => champions.id, { onDelete: "cascade" }),
    stars: smallint().notNull(),
  },
  (table) => [
    uniqueIndex("saved_defense_nodes_unique").on(
      table.savedDefenseId,
      table.battlegroup,
      table.node,
    ),
    check("saved_defense_nodes_battlegroup_range", sql`${table.battlegroup} between 1 and 3`),
    check(
      "saved_defense_nodes_node_range",
      sql`${table.node} between 1 and ${sql.raw(String(WAR_NODE_COUNT))}`,
    ),
  ],
);

export type SavedDefense = typeof savedDefenses.$inferSelect;
