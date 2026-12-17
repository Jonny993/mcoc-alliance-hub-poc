# @mcoc/web

The Next.js 16 application (App Router, React 19, Tailwind CSS 4). See the [architecture overview](../../docs/architecture/overview.md) and [ADR 0003](../../docs/adr/0003-nextjs-app-router.md).

## Run locally

```bash
cp .env.example .env          # at the repository root, then set DATABASE_URL
pnpm --filter web dev         # http://localhost:3000
```

`next.config.ts` loads the repository-root `.env`, so one file serves every workspace (the database scripts read the same file). Variables already set in the shell, on Vercel or in CI always win over the file. Use `PORT=3001` to change the port.

## Structure

```
src/
  app/                 Routes – thin, compose features
    api/health/        GET /api/health
  features/<name>/     Feature code: components, actions.ts, queries.ts, schemas.ts
  lib/                 Cross-cutting helpers (env, db)
  instrumentation.ts   Validates the environment when the server starts
```

Rules:

- Server-only modules import `server-only`.
- Environment variables are read only through `serverEnv()` in `src/lib/env.ts`.
- The database is accessed only through `db()` in `src/lib/db.ts`.

## Environment variables

| Name                                  | Required | Description                                            |
| ------------------------------------- | -------- | ------------------------------------------------------ |
| `DATABASE_URL`                        | yes      | PostgreSQL connection string (Neon)                    |
| `APP_VERSION`                         | no       | Release version shown by `/api/health` (default `dev`) |
| `VERCEL_ENV`, `VERCEL_GIT_COMMIT_SHA` | no       | Set automatically by Vercel                            |

Invalid or missing variables stop the server at startup with a list of problems.

## Health check

`GET /api/health` returns `200` when every check passes and `503` otherwise:

```json
{
  "status": "ok",
  "version": "0.1.0",
  "commit": "b6a01f0",
  "environment": "preview",
  "checks": { "database": { "ok": true, "latencyMs": 12 } },
  "timestamp": "2026-12-17T16:56:04.372Z"
}
```

## Security headers

Set for every route in `next.config.ts`: `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, a minimal `Content-Security-Policy` (`frame-ancestors`, `base-uri`, `form-action`, `object-src`) and `Strict-Transport-Security`. The `X-Powered-By` header is disabled.
