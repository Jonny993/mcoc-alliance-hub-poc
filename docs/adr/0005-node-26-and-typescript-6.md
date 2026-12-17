# 0005. Node.js 26 LTS and TypeScript 6

- Status: Accepted
- Date: 2026-12-17

## Context

Older Node.js lines carry known security issues; the maintainer wants the latest version. Node.js 26 entered LTS in October 2026. TypeScript 7 (native compiler) is published, but `typescript-eslint` and `eslint-config-next` support only TypeScript `<6.1`.

## Decision

- **Node.js 26 LTS**, pinned through `.nvmrc` and `engines`.
- **TypeScript 6.0.x**, the latest version supported by the lint toolchain.

## Consequences

- Contributors use a Node version manager.
- Moving to TypeScript 7 is tracked as a future issue once the lint toolchain supports it.
