import { sql } from "drizzle-orm";
import { integer, jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";

/** One node of a battlegroup plan. Champions are referenced by catalog slug. */
export interface WarNodePlan {
  defender?: string | undefined;
  attacker?: string | undefined;
  /** In-game name of the member who fights this node. */
  player?: string | undefined;
  strategy?: string | undefined;
  videoUrl?: string | undefined;
}

export interface WarBattlegroupPlan {
  /** Keyed by node number, "1" to "50". */
  nodes: Record<string, WarNodePlan>;
}

export interface WarPlanData {
  /** Bans for the whole war, shared by the three battlegroups (catalog slugs). */
  bans: string[];
  /** Season tactic or global note shown above the map. */
  tactic?: string | undefined;
  battlegroups: [WarBattlegroupPlan, WarBattlegroupPlan, WarBattlegroupPlan];
}

export const emptyWarPlanData = (): WarPlanData => ({
  bans: [],
  battlegroups: [{ nodes: {} }, { nodes: {} }, { nodes: {} }],
});

/**
 * Alliance War plans ("Prep 1", "War 3"…). The plan body is one JSON document validated by the
 * app; it is small (3 battlegroups × 50 nodes) and always read and written as a whole.
 */
export const warPlans = pgTable("war_plans", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  name: text().notNull(),
  map: text().notNull().default("classic"),
  season: integer(),
  data: jsonb()
    .$type<WarPlanData>()
    .notNull()
    .default(sql`'{"bans":[],"battlegroups":[{"nodes":{}},{"nodes":{}},{"nodes":{}}]}'::jsonb`),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

export type WarPlan = typeof warPlans.$inferSelect;
export type NewWarPlan = typeof warPlans.$inferInsert;
