/**
 * Apply pending SQL migrations from ./migrations over the Neon HTTP driver
 * (same driver as the app; works where raw TCP is not available).
 *
 * Usage: pnpm --filter @mcoc/db db:migrate   (reads DATABASE_URL, falls back to the root .env)
 */
import { fileURLToPath } from "node:url";

import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { migrate } from "drizzle-orm/neon-http/migrator";

try {
  process.loadEnvFile(fileURLToPath(new URL("../../../.env", import.meta.url)));
} catch {
  // No root .env file: rely on the environment.
}

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is required to run migrations.");
  process.exit(1);
}

const host = new URL(url).host;
const migrationsFolder = fileURLToPath(new URL("../migrations", import.meta.url));

console.warn(`Applying migrations to ${host} ...`);
const startedAt = performance.now();
await migrate(drizzle({ client: neon(url) }), {
  migrationsFolder,
  migrationsSchema: "drizzle",
  migrationsTable: "__drizzle_migrations",
});
console.warn(`Migrations applied in ${Math.round(performance.now() - startedAt)} ms.`);
