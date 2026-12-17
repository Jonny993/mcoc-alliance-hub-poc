# Getting started

## Prerequisites

| Tool    | Version    | Notes                                                                                                                                                                                                      |
| ------- | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Node.js | 26 LTS     | Pinned in `.nvmrc`. Use a version manager: [nvm-windows](https://github.com/coreybutler/nvm-windows), [nvm](https://github.com/nvm-sh/nvm) (macOS, Linux) or [fnm](https://github.com/Schniz/fnm) (any OS) |
| pnpm    | 12.x       | Pinned in `package.json` (`packageManager`). Install it globally with `npm install -g pnpm@12` (Corepack is no longer bundled with Node.js 25+)                                                            |
| Git     | any recent |                                                                                                                                                                                                            |

Install Node with a version manager:

```bash
# fnm (any OS) – reads .nvmrc
fnm install && fnm use

# nvm-windows (run as administrator)
nvm install 26.15.0 && nvm use 26.15.0
```

Remove any system-wide Node.js installation first: it conflicts with version managers on Windows.

## Setup

```bash
git clone https://github.com/Jonny993/mcoc-alliance-hub-poc.git
cd mcoc-alliance-hub-poc
pnpm install
```

`engineStrict` is enabled: installing with a Node version older than 26 fails on purpose.

Then configure the environment and start the web app:

```bash
cp .env.example .env   # set DATABASE_URL (see docs/development/database.md)
pnpm --filter web dev  # http://localhost:3000
```

## Workspace layout

```
apps/        Deployable applications (web, bot)
packages/    Shared code (config, ui, db, game-data)
docs/        Documentation
```

See the [architecture overview](../architecture/overview.md) for the role of each workspace.

## Scripts

Run from the repository root; Turborepo runs the task in every workspace that defines it, in dependency order, with caching.

| Script                 | Description                                                    |
| ---------------------- | -------------------------------------------------------------- |
| `pnpm dev`             | Start every app in development mode                            |
| `pnpm build`           | Build all workspaces                                           |
| `pnpm lint`            | Lint all workspaces                                            |
| `pnpm typecheck`       | Type-check all workspaces                                      |
| `pnpm test`            | Run unit tests                                                 |
| `pnpm clean`           | Remove build outputs, caches and `node_modules`                |
| `pnpm storybook`       | Start Storybook for `@mcoc/ui` on port 6006                    |
| `pnpm build-storybook` | Build the static Storybook into `packages/ui/storybook-static` |

Run a task in a single workspace with a filter, e.g. `pnpm --filter web dev`.

## TypeScript

Every workspace extends a base from [`@mcoc/config`](../../packages/config/README.md). The base enables `strict`, `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes`. TypeScript is pinned to 6.0.x (see [ADR 0005](../adr/0005-node-26-and-typescript-6.md)).
