# Coding standards

## Tooling

| Tool       | Version                             | Config                                                                |
| ---------- | ----------------------------------- | --------------------------------------------------------------------- |
| ESLint     | 9.39.x (flat config)                | `@mcoc/config/eslint/base`, `@mcoc/config/eslint/next`                |
| Prettier   | 3.x + `prettier-plugin-tailwindcss` | `@mcoc/config/prettier`, re-exported by the root `prettier.config.js` |
| TypeScript | 6.0.x, strict                       | `@mcoc/config/typescript/*`                                           |

ESLint stays on **9.x**: the plugins bundled with `eslint-config-next` (React, import, jsx-a11y) do not declare support for ESLint 10 yet. Upgrading is a future issue.

## Using the shared configs

A library workspace:

```js
// eslint.config.js
import { base } from "@mcoc/config/eslint/base";

export default base;
```

A Next.js app:

```js
// eslint.config.js
import { next } from "@mcoc/config/eslint/next";

export default next;
```

Every workspace defines a `lint` script (`eslint .`) so that `pnpm lint` runs it through Turborepo.

## Commands

| Command             | Description                               |
| ------------------- | ----------------------------------------- |
| `pnpm lint`         | Lint every workspace                      |
| `pnpm format`       | Format the whole repository with Prettier |
| `pnpm format:check` | Fail if any file is not formatted         |

## On commit

Staged files are formatted and lint-fixed automatically by the `pre-commit` hook (see [commit conventions](../process/commit-conventions.md#enforcement)). ESLint runs with `v10_config_lookup_from_file`, so each file uses the `eslint.config.js` of its own workspace; the root `eslint.config.js` covers only root-level files.

## Rules worth knowing

- Formatting is Prettier's job; ESLint formatting rules are disabled (`eslint-config-prettier`).
- Type-only imports use `import { type X }` (`consistent-type-imports`).
- Unused variables are errors; prefix intentionally unused ones with `_`.
- `console.log` is a warning; use `console.warn`/`console.error` or a logger.
- Unused `eslint-disable` comments are errors.

## Conventions

- English for every identifier, comment and string ([ADR 0010](../adr/0010-english-only.md)).
- File names in `kebab-case`; React components exported in `PascalCase`.
- Database objects in `snake_case`.
- Prefer named exports, except where a framework requires a default export (Next.js pages, configs).

## Supply-chain protection

pnpm 12 waits a minimum age before installing newly published versions. When a pinned version is newer than that window, pnpm records it under `minimumReleaseAgeExclude` in `pnpm-workspace.yaml`. Review those entries in pull requests.
