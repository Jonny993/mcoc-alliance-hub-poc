# Architecture overview

> Planned architecture. Sections are updated as milestones land.
>
> Implemented so far: `packages/config`, `packages/db`, `packages/ui` (tokens, themes, Storybook), `packages/game-data` (champion import), `apps/web` (app shell, champion catalog, war plan, `/api/health`).

## System context

```
            ┌──────────────┐        ┌──────────────────┐
 Players ──▶│  apps/web    │◀──────▶│  Neon PostgreSQL │
 (mobile)   │  Next.js 16  │        └──────────────────┘
            └──────┬───────┘                ▲
                   │ deep links             │
            ┌──────▼───────┐                │
 Players ──▶│  Telegram    │◀──────▶ apps/bot (M7)
            └──────────────┘
 Community data sources ──▶ packages/game-data ──▶ database (M3)
```

- **apps/web** – the product. Server Components for reads, Server Actions for writes, Route Handlers only where an HTTP API is required (Telegram webhook, health check).
- **Neon PostgreSQL** – single relational database; one Neon branch per environment (see [Environments](../process/environments.md)).
- **apps/bot** – Telegram bot. Stores only Telegram `file_id`s for fight videos; videos stay on Telegram.
- **packages/game-data** – ingestion pipeline that turns community sources into catalog records.

## Monorepo layout

```
apps/
  web/            Next.js application
  bot/            Telegram bot (M7)
packages/
  ui/             Design system and component library (M2)
  db/             Drizzle schema, migrations, database client
  game-data/      Catalog ingestion pipeline (M3)
  config/         Shared TypeScript, ESLint and Prettier configuration
docs/             Documentation
```

Rules:

- `packages/*` never import from `apps/*`.
- `packages/ui` has no data-access code; it receives data through props.
- Only `packages/db` talks to the database driver.

## Inside `apps/web`

Code is organised by **feature**, not by technical type:

```
apps/web/src/
  app/                    Routes (App Router) – thin, compose features
  features/
    war/
      components/         Feature-specific UI
      actions.ts          Server Actions (validated with Zod)
      queries.ts          Read functions used by Server Components
      schemas.ts          Zod schemas shared by forms and actions
    roster/
    alliance/
    catalog/
  lib/                    Cross-cutting helpers (env, db, later auth and logging)
  instrumentation.ts      Validates environment variables at server start
```

See [`apps/web/README.md`](../../apps/web/README.md) for the conventions in place.

## Data model (draft)

Relational by design: the domain is a graph of alliances, members, rosters, wars and assignments.

- **User**, **Alliance**, **Membership** (role, planner flag, battlegroup)
- **Champion**, **ChampionClass**, **Tag**, **Ability**, **Synergy**, **Relic** (catalog)
- **RosterEntry** (member × champion: stars, rank, ascension, signature)
- **Season** → **War** → **Battlegroup plan** → **NodeAssignment** (defender, attacker, player, path)
- **DefensePlacement**, **Counter**, **FightVideo**

The authoritative schema lives in `packages/db` once M1 lands.
