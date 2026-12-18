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

/**
 * Roles of a member: officers plan the war, members only edit their own roster. The admin is not a
 * member role: it is the account that owns the alliance (`alliances.ownerUserId`), takes no seat
 * and needs no battlegroup. An admin who also plays has a normal member row too.
 */
export const memberRoles = ["officer", "member"] as const;
export type MemberRole = (typeof memberRoles)[number];

export const memberRole = pgEnum("member_role", memberRoles);

export const alliances = pgTable(
  "alliances",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    name: text().notNull(),
    /** Future link to the account that owns (administers) the alliance; empty until accounts exist. */
    ownerUserId: text(),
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
