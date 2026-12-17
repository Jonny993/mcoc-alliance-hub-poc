# Database

PostgreSQL 18 on Neon, accessed through Drizzle ORM from [`@mcoc/db`](../../packages/db/README.md). Decision: [ADR 0004](../adr/0004-postgresql-on-neon-with-drizzle.md).

## Branches

| Neon branch     | ID                       | Used by                                          |
| --------------- | ------------------------ | ------------------------------------------------ |
| `production`    | `br-bold-shape-bgevax8j` | `main` / production                              |
| `develop`       | `br-green-boat-bg4w0cgx` | `develop` / test environment                     |
| `tmp/*`         | short-lived              | Agents, to verify migrations; deleted afterwards |
| personal branch | your own                 | Local development                                |

Never change the `production` branch by hand: every change goes through a migration.

## Local setup

1. Create a personal branch from `develop` in the Neon console.
2. Copy `.env.example` to `.env` at the repository root and set `DATABASE_URL` to that branch's connection string.
3. Apply migrations: `pnpm --filter @mcoc/db db:migrate`.

## Changing the schema

1. Edit or add tables in `packages/db/src/schema/` (one file per domain, re-exported from `schema/index.ts`).
2. Generate a migration: `pnpm --filter @mcoc/db db:generate --name <short-description>`.
3. Review the generated SQL in `packages/db/migrations/` and commit it with the schema change.
4. Apply it to your personal branch and test.
5. After merge, the CI applies migrations to `develop`; after the release merge, to `production` (see [Release process](../process/release.md)).

Generated migrations are never edited after they have been merged; fix mistakes with a new migration.

## Naming conventions

- English names only.
- TypeScript uses `camelCase`; the database uses `snake_case`. Drizzle's `casing: "snake_case"` maps them automatically, so columns are declared without explicit names (`updatedAt: timestamp()` becomes `updated_at`).
- Tables in singular-or-plural consistently per domain; prefer plural for collections (`champions`, `roster_entries`).
- Every table has a primary key; timestamps use `timestamp with time zone`.
- Migration history is stored in `drizzle.__drizzle_migrations`.

## Driver

The Neon serverless **HTTP** driver is used everywhere (Vercel, CI, local). It needs no TCP connection pool and works from environments that only allow HTTPS. Interactive transactions are not supported over HTTP; use `db.batch()` for atomic multi-statement writes, or revisit this choice in an ADR if real transactions become necessary.

## Health check

`checkDatabase(db)` runs `select 1` and returns `{ ok, latencyMs }` or `{ ok: false, error }` without throwing. The web app exposes it through `/api/health` (#5).
