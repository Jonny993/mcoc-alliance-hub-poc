# 0002. Monorepo with pnpm workspaces and Turborepo

- Status: Accepted
- Date: 2026-12-17

## Context

The product needs a web app, a Telegram bot (M7), a reusable component library (M2) and a game data pipeline (M3). They share the database schema and UI components.

## Decision

Use a single repository with **pnpm workspaces** and **Turborepo**: `apps/*` for deployable applications, `packages/*` for shared code (`ui`, `db`, `game-data`, `config`).

## Consequences

- Shared code is imported as workspace packages instead of being duplicated.
- Clear boundaries: packages never import from apps.
- Turborepo caches tasks and runs only what changed.
- Slightly more initial configuration than a single Next.js app.
