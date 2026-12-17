# 0004. PostgreSQL on Neon with Drizzle ORM

- Status: Accepted
- Date: 2026-12-17

## Context

The domain is highly relational (alliances, members, rosters, wars, nodes, assignments). A document database was considered and rejected: it would duplicate data and push joins into application code. Hosting must be free for a personal POC.

## Decision

- **PostgreSQL** hosted on **Neon** (free plan, Frankfurt region). Neon scales to zero when idle and supports database branches per environment.
- **Drizzle ORM** for a typed schema and SQL migrations, in `packages/db`.
- The **Neon serverless (HTTP) driver**, which works on Vercel and from environments without raw TCP access.

## Consequences

- One Neon branch per environment ([Environments](../process/environments.md)).
- JSON columns are available for semi-structured data (e.g. counter notes).
- Free plan limits (storage, compute hours) must be monitored.
