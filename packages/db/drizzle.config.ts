import { defineConfig } from "drizzle-kit";

// Load the repository-level .env for local use; CI provides DATABASE_URL directly.
try {
  process.loadEnvFile("../../.env");
} catch {
  // No .env file: rely on the environment.
}

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/schema/index.ts",
  out: "./migrations",
  casing: "snake_case",
  strict: true,
  verbose: true,
  migrations: {
    schema: "drizzle",
    table: "__drizzle_migrations",
  },
  ...(process.env.DATABASE_URL ? { dbCredentials: { url: process.env.DATABASE_URL } } : {}),
});
