import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  pgEnum,
  pgTable,
  smallint,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

/** An alliance has three battlegroups of ten players each. */
export const BATTLEGROUPS = [1, 2, 3] as const;
export type Battlegroup = (typeof BATTLEGROUPS)[number];
export const MEMBERS_PER_BATTLEGROUP = 10;
export const MAX_ALLIANCE_MEMBERS = BATTLEGROUPS.length * MEMBERS_PER_BATTLEGROUP;

/** Roles inside an alliance: the admin created it, officers plan the war, members edit their roster. */
export const memberRoles = ["admin", "officer", "member"] as const;
export type MemberRole = (typeof memberRoles)[number];

export const memberRole = pgEnum("member_role", memberRoles);

export const alliances = pgTable(
  "alliances",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    name: text().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("alliances_name_unique").on(sql`lower(${table.name})`)],
);

/**
 * People in an alliance. Until accounts exist (M4), the admin enters them by hand: there is no
 * email. `userId` stays empty until a later change links a member to a signed-in account.
 */
export const allianceMembers = pgTable(
  "alliance_members",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    allianceId: integer()
      .notNull()
      .references(() => alliances.id, { onDelete: "cascade" }),
    inGameName: text().notNull(),
    telegramName: text(),
    /** Exactly one battlegroup per member. */
    battlegroup: smallint().notNull(),
    role: memberRole().notNull().default("member"),
    /** Future link to an account (auth provider user id); null for members entered by hand. */
    userId: text(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("alliance_members_name_unique").on(
      table.allianceId,
      sql`lower(${table.inGameName})`,
    ),
    uniqueIndex("alliance_members_user_unique").on(table.allianceId, table.userId),
    index("alliance_members_battlegroup_idx").on(table.allianceId, table.battlegroup),
    check("alliance_members_battlegroup_range", sql`${table.battlegroup} between 1 and 3`),
  ],
);

export type Alliance = typeof alliances.$inferSelect;
export type NewAlliance = typeof alliances.$inferInsert;
export type AllianceMember = typeof allianceMembers.$inferSelect;
export type NewAllianceMember = typeof allianceMembers.$inferInsert;
