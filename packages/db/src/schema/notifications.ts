import { sql } from "drizzle-orm";
import {
  index,
  integer,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

import { alliances } from "./alliance";
import { sessions, users } from "./auth";

/** What a notification is about. Written as text: a new kind needs no migration. */
export const notificationKinds = ["join-request", "accepted", "war-plan", "defense-plan"] as const;
export type NotificationKind = (typeof notificationKinds)[number];

/** The in-app list: one row per person. It is there whether or not a push was delivered. */
export const notifications = pgTable(
  "notifications",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    allianceId: integer()
      .notNull()
      .references(() => alliances.id, { onDelete: "cascade" }),
    kind: text().$type<NotificationKind>().notNull(),
    /** The thing it is about, such as "account:12": once handled, it is read for everybody. */
    subject: text().notNull(),
    title: text().notNull(),
    body: text().notNull(),
    /** Path inside the app that a tap opens. */
    href: text().notNull(),
    readAt: timestamp({ withTimezone: true }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("notifications_user_idx").on(table.userId, table.createdAt),
    index("notifications_unread_idx")
      .on(table.userId)
      .where(sql`${table.readAt} is null`),
    index("notifications_subject_idx").on(table.allianceId, table.subject),
  ],
);

/** The kinds an account chose not to receive. No row means it receives them. */
export const notificationOptOuts = pgTable(
  "notification_opt_outs",
  {
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    kind: text().$type<NotificationKind>().notNull(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.kind] })],
);

/**
 * The devices that receive push notifications. A device belongs to the session that turned them
 * on, so signing out (which deletes the session) stops them whatever the browser does.
 */
export const pushSubscriptions = pgTable(
  "push_subscriptions",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    sessionId: text()
      .notNull()
      .references(() => sessions.id, { onDelete: "cascade" }),
    /** Address given by the browser's push service. */
    endpoint: text().notNull(),
    p256dh: text().notNull(),
    auth: text().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("push_subscriptions_endpoint_unique").on(table.endpoint),
    index("push_subscriptions_user_idx").on(table.userId),
    index("push_subscriptions_session_idx").on(table.sessionId),
  ],
);

/**
 * The last time an officer sent a notification about something: shown before sending again, and
 * what stops the same one from going out twice in a row.
 */
export const notificationSends = pgTable(
  "notification_sends",
  {
    allianceId: integer()
      .notNull()
      .references(() => alliances.id, { onDelete: "cascade" }),
    /** For example "war:12:1", the attack plan of battlegroup 1. */
    subject: text().notNull(),
    sentBy: text().references(() => users.id, { onDelete: "set null" }),
    recipients: smallint().notNull().default(0),
    sentAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.allianceId, table.subject] })],
);

export type Notification = typeof notifications.$inferSelect;
export type PushSubscriptionRow = typeof pushSubscriptions.$inferSelect;
