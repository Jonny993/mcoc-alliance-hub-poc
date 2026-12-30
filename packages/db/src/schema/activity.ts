import { index, integer, pgTable, text, timestamp } from "drizzle-orm/pg-core";

import { allianceMembers, alliances } from "./alliance";
import { users } from "./auth";

/** A visit opens a section; a change is something a person saved, added or removed. */
export const activityKinds = ["visit", "change"] as const;
export type ActivityKind = (typeof activityKinds)[number];

/**
 * What people do in the app, for the hub admin. Entries older than 90 days are deleted. A visit is
 * one row per section: opening it again within 30 minutes moves `lastAt` instead of adding a row.
 */
export const activityLog = pgTable(
  "activity_log",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    /** Null for pages that belong to no alliance (champions, settings). */
    allianceId: integer().references(() => alliances.id, { onDelete: "set null" }),
    kind: text().$type<ActivityKind>().notNull(),
    /** The player they were playing as, when the account has several in the alliance. */
    memberId: integer().references(() => allianceMembers.id, { onDelete: "set null" }),
    /** Section id as in the menu: "roster", "war", "champions"... */
    section: text().notNull(),
    /** The kind of device it was done on: phone, tablet or desktop. */
    device: text(),
    /** One line for a change; empty for a visit. */
    summary: text().notNull().default(""),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    lastAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("activity_log_last_idx").on(table.lastAt),
    index("activity_log_user_idx").on(table.userId, table.lastAt),
    index("activity_log_visit_idx").on(table.userId, table.section, table.kind, table.lastAt),
  ],
);
