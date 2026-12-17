# 0006. ESLint and Prettier

- Status: Accepted
- Date: 2026-12-17

## Context

Biome and ESLint + Prettier were considered. ESLint + Prettier are the Next.js default and familiar to the maintainer.

## Decision

Use **ESLint** (flat config, `eslint-config-next`, `typescript-eslint`) for linting and **Prettier** for formatting, shared from `packages/config`.

## Consequences

- Two tools to configure; slower than Biome on large codebases (not a concern at this size).
