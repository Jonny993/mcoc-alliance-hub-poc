# 0003. Next.js App Router with Server Actions

- Status: Accepted
- Date: 2026-12-17

## Context

The reference app uses Next.js with React Server Components and Server Actions. The maintainer's stack is JavaScript/TypeScript.

## Decision

Build `apps/web` with **Next.js 16 (App Router)** and React 19. Reads happen in Server Components, writes through Server Actions validated with **Zod**. Route Handlers are used only when an HTTP endpoint is required. Code is organised by feature (see the [architecture overview](../architecture/overview.md)).

## Consequences

- No separate REST API to maintain for the web UI.
- Input validation is mandatory in every Server Action.
- Real-time features (M8) need an additional mechanism.
