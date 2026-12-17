import { pgTable, text, timestamp } from "drizzle-orm/pg-core";

/**
 * Key/value store for application-level metadata (e.g. schema baseline, feature flags).
 * Also used to validate the migration pipeline.
 */
export const appMeta = pgTable("app_meta", {
  key: text().primaryKey(),
  value: text().notNull(),
  updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

export type AppMeta = typeof appMeta.$inferSelect;
export type NewAppMeta = typeof appMeta.$inferInsert;
