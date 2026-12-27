# Testing

| Level      | Tool            | Where                                    | Command         |
| ---------- | --------------- | ---------------------------------------- | --------------- |
| Unit       | Vitest 5        | `src/**/*.test.ts(x)` in every workspace | `pnpm test`     |
| End-to-end | Playwright 1.66 | `apps/web/e2e/*.spec.ts`                 | `pnpm test:e2e` |

## Unit tests (Vitest)

- Each workspace has a `vitest.config.ts` that starts from `@mcoc/config/vitest` (Node environment, V8 coverage).
- Test files sit next to the code they test: `env.ts` → `env.test.ts`.
- `pnpm test` runs every workspace through Turborepo; inside a workspace use `pnpm test:watch` or `pnpm test:coverage`.
- In `apps/web`, `server-only` is aliased to an empty module (`test/server-only.ts`) and `@/` resolves to `src/`.
- Unit tests never touch a real database: test validation, mapping and pure logic; integration with Neon is covered end to end.

## End-to-end tests (Playwright)

Projects, mobile first:

| Project          | Device         | Engine   |
| ---------------- | -------------- | -------- |
| `mobile-chrome`  | Pixel 7        | Chromium |
| `mobile-safari`  | iPhone 15      | WebKit   |
| `desktop-chrome` | Desktop Chrome | Chromium |

By default Playwright builds the app and starts it on port `3100` (`E2E_PORT`), reusing a running server locally. It needs a `DATABASE_URL`.

### The database of a test run

**End-to-end tests, tours and repeated runs never use Neon or production.** Neon's Free plan stops a whole project when its monthly network transfer or compute hours run out, and test runs use them up fast. The Playwright configuration refuses a Neon connection string and the production address.

Use a Postgres on your machine. The preload [`scripts/neon-local.mjs`](../../scripts/neon-local.mjs) lets the app, the migrations and the importers reach it, and only acts on a `DATABASE_URL` whose host ends in `.local.test` (queries go to `localhost`). CI does the same with a throwaway Postgres 18 in the job. In Git Bash, from the repository root, with an empty database named `e2e`:

```bash
export DATABASE_URL=postgresql://postgres:postgres@db.local.test:5432/e2e
export NODE_OPTIONS="--import $(node -p "require('url').pathToFileURL('scripts/neon-local.mjs').href")"
pnpm --filter @mcoc/db db:migrate
pnpm --filter @mcoc/game-data import:champions
pnpm --filter @mcoc/game-data import:gg
pnpm --filter @mcoc/db db:mock:seed --random
pnpm test:e2e
```

```bash
pnpm --filter web exec playwright install chromium webkit   # once
pnpm test:e2e                                               # all projects
pnpm --filter web test:e2e --project=mobile-chrome          # one project
```

| Variable                              | Effect                                                                      |
| ------------------------------------- | --------------------------------------------------------------------------- |
| `E2E_BASE_URL`                        | Test an already running or deployed environment; no local server is started |
| `E2E_EXPECT_HEALTHY=1`                | `/api/health` must report `ok` (used in CI)                                 |
| `E2E_PORT`                            | Port of the local server (default `3100`)                                   |
| `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` | Use an existing Chrome/Chromium instead of Playwright's download            |

API-only tests run once, on `desktop-chrome`.

## Writing tests

- Prefer user-facing queries: `getByRole`, `getByLabel`, `getByText`.
- Every UI feature gets at least one e2e test on a mobile project.
- Keep e2e tests independent: no shared state between tests.
