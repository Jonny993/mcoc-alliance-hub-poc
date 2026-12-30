import { sql } from "drizzle-orm";
import {
  boolean,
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

import { users } from "./auth";

/** An alliance has three battlegroups of ten players each. */
export const BATTLEGROUPS = [1, 2, 3] as const;
export type Battlegroup = (typeof BATTLEGROUPS)[number];
export const MEMBERS_PER_BATTLEGROUP = 10;
export const MAX_ALLIANCE_MEMBERS = BATTLEGROUPS.length * MEMBERS_PER_BATTLEGROUP;
/** Players one account may have in the same alliance: a person can play a second or third account. */
export const MAX_PLAYERS_PER_ACCOUNT = 3;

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
    /** Short in-game tag, such as "ZA". Empty when not set. */
    tag: text().notNull().default(""),
    /** The tag without symbols, used in the addresses: /<slug>/war. */
    slug: text().notNull().unique(),
    /** Unused: the admin belongs to the hub, not to one alliance (ADR 0012). */
    ownerUserId: text(),
    /**
     * Set when the hub admin deleted the alliance. Nothing is erased: the alliance is hidden, its
     * active members are disabled with this same instant, and restoring brings exactly those back.
     * The name and the slug stay taken.
     */
    archivedAt: timestamp({ withTimezone: true }),
    /** The account that deleted it, when there was one. */
    archivedBy: text().references(() => users.id, { onDelete: "set null" }),
    /** Whether the alliance enters the wars of a season and of an off season. */
    playsSeason: boolean().notNull().default(true),
    playsOffSeason: boolean().notNull().default(true),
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
    /** The signed-in account of this player; null for members entered by hand. Linked by the admin. */
    userId: text().references(() => users.id, { onDelete: "set null" }),
    /**
     * When the player got this account, set by the database. An account with several players is
     * named after the one it has had longest: the others were added to it later.
     */
    linkedAt: timestamp({ withTimezone: true }),
    /** Who made this member an officer: besides the hub admin, only they can take the role back. */
    officerAppointedBy: text().references(() => users.id, { onDelete: "set null" }),
    /**
     * Set when the member was removed from the alliance. Removal is logical only: the row, its
     * roster, battlegroup and account link stay, and the hub admin can bring the player back.
     * A disabled member is not part of the alliance: they take no seat and see nothing of it.
     */
    disabledAt: timestamp({ withTimezone: true }),
    /** The account that removed them, when there was one. */
    disabledBy: text().references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("alliance_members_name_unique").on(
      table.allianceId,
      sql`lower(${table.inGameName})`,
    ),
    // One account can play several players of an alliance (see MAX_PLAYERS_PER_ACCOUNT).
    index("alliance_members_user_idx").on(table.allianceId, table.userId),
    index("alliance_members_battlegroup_idx").on(table.allianceId, table.battlegroup),
    check("alliance_members_battlegroup_range", sql`${table.battlegroup} between 1 and 3`),
  ],
);

/**
 * Invite links created by the admin. Only a hash of the token is stored: the link is shown once,
 * when it is created. A link is valid until it expires or is revoked and can be used by many people.
 */
export const allianceInvites = pgTable(
  "alliance_invites",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    allianceId: integer()
      .notNull()
      .references(() => alliances.id, { onDelete: "cascade" }),
    /** A link for one player: whoever accepts it is linked to this member, once. */
    memberId: integer().references(() => allianceMembers.id, { onDelete: "cascade" }),
    tokenHash: text().notNull().unique(),
    createdByUserId: text().references(() => users.id, { onDelete: "set null" }),
    expiresAt: timestamp({ withTimezone: true }).notNull(),
    revokedAt: timestamp({ withTimezone: true }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("alliance_invites_alliance_idx").on(table.allianceId)],
);

/**
 * Accounts that accepted an invite of an alliance. That alone shows nothing: the hub admin links
 * the account to the player's member row (`alliance_members.user_id`), which gives access.
 */
export const allianceAccounts = pgTable(
  "alliance_accounts",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    allianceId: integer()
      .notNull()
      .references(() => alliances.id, { onDelete: "cascade" }),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    inviteId: integer().references(() => allianceInvites.id, { onDelete: "set null" }),
    joinedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  // A person may play in more than one alliance.
  (table) => [uniqueIndex("alliance_accounts_user_unique").on(table.allianceId, table.userId)],
);

export type Alliance = typeof alliances.$inferSelect;
export type NewAlliance = typeof alliances.$inferInsert;
export type AllianceMember = typeof allianceMembers.$inferSelect;
export type NewAllianceMember = typeof allianceMembers.$inferInsert;
export type AllianceInvite = typeof allianceInvites.$inferSelect;
export type AllianceAccount = typeof allianceAccounts.$inferSelect;
