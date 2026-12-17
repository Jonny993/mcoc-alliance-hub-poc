import { neon } from "@neondatabase/serverless";
import { sql } from "drizzle-orm";
import { drizzle, type NeonHttpDatabase } from "drizzle-orm/neon-http";
import { z } from "zod";

import * as schema from "./schema";

export type Database = NeonHttpDatabase<typeof schema>;

const databaseUrlSchema = z
  .string({ error: "DATABASE_URL is required" })
  .url("DATABASE_URL must be a valid URL")
  .refine((value) => value.startsWith("postgres://") || value.startsWith("postgresql://"), {
    message: "DATABASE_URL must be a PostgreSQL connection string",
  });

/**
 * Create a Drizzle client over the Neon serverless HTTP driver.
 * Works on Vercel and in environments without raw TCP access.
 */
export function createDatabase(
  databaseUrl: string | undefined = process.env.DATABASE_URL,
): Database {
  const url = databaseUrlSchema.parse(databaseUrl);
  return drizzle({ client: neon(url), schema, casing: "snake_case" });
}

export type DatabaseHealth = { ok: true; latencyMs: number } | { ok: false; error: string };

/** Run a trivial query to check connectivity. Never throws. */
export async function checkDatabase(db: Database): Promise<DatabaseHealth> {
  const startedAt = performance.now();
  try {
    await db.execute(sql`select 1`);
    return { ok: true, latencyMs: Math.round(performance.now() - startedAt) };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Unknown database error" };
  }
}
