import { pgTable, primaryKey, text, timestamp } from "drizzle-orm/pg-core";

import { users } from "./auth";

/**
 * Things an account has already seen or dismissed, such as a tutorial: one row per account and
 * flag, so it follows the person across devices.
 */
export const userFlags = pgTable(
  "user_flags",
  {
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    flag: text().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.flag] })],
);
