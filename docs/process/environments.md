# Environments

| Environment  | Git branch              | Hosting                       | Database (Neon branch)                                  |
| ------------ | ----------------------- | ----------------------------- | ------------------------------------------------------- |
| Production   | `main`                  | Vercel production             | `production` (`br-bold-shape-bgevax8j`)                 |
| Test         | `develop`               | Vercel preview (branch alias) | `develop` (`br-green-boat-bg4w0cgx`)                    |
| Feature work | `feature/*`, `bugfix/*` | Not deployed                  | Short-lived Neon branches created and deleted by agents |
| Local        | any                     | `pnpm dev`                    | A personal Neon branch                                  |

Neon project: `blue-queen-34785208` (region `aws-eu-central-1`, PostgreSQL 18).

## Deployment rules

- Vercel project root directory: `apps/web`. Build settings live in [`apps/web/vercel.json`](../../apps/web/vercel.json):
  - `installCommand` pins pnpm 12 (`npx --yes pnpm@12.29.0 install --frozen-lockfile`); Vercel would otherwise pick pnpm 9/10 from the lockfile format.
  - `ignoreCommand` builds only `main` and `develop`; every other branch is skipped.
- Node.js 26 is Vercel's default and matches `engines`.
- `main` is the Vercel **production branch**; `develop` deploys as a preview with a stable branch URL.
- Database migrations, then the champion import, run in GitHub Actions after the merge, in parallel with the Vercel build. A schema change that the new code needs can therefore be live a few seconds after the code. Acceptable for the POC; moving deployments into the CI after `migrate` is a future improvement.

## Vercel setup (maintainer, once)

1. **Add New → Project → Import** `Jonny993/mcoc-alliance-hub-poc` (grant the Vercel GitHub App access to this repository only).
2. **Root Directory:** `apps/web`. Framework, install and build commands come from `vercel.json`; leave the overrides off.
3. **Environment Variables** (before the first deploy):
   - `DATABASE_URL` for **Production**: connection string of the Neon branch `production`.
   - `DATABASE_URL` for **Preview**, limited to the branch `develop`: connection string of the Neon branch `develop`.
4. **Deploy**, then **Settings → Environments → Production → Branch Tracking**: set the production branch to `main`.
5. Redeploy `develop` and open `https://<develop-branch-url>/api/health`: it must answer `"status":"ok"`.

## GitHub Actions environments

The CI workflow uses two GitHub environments, created by the maintainer in **Settings → Environments**:

| GitHub environment | Used for pushes to | Secret `DATABASE_URL` points to |
| ------------------ | ------------------ | ------------------------------- |
| `develop`          | `develop`          | Neon branch `develop`           |
| `production`       | `main`             | Neon branch `production`        |

## Secrets

Secrets never appear in issues, pull requests, chat or logs.

| Name                 | Where                                            | Purpose                           |
| -------------------- | ------------------------------------------------ | --------------------------------- |
| `DATABASE_URL`       | Vercel (per environment), GitHub Actions secrets | PostgreSQL connection string      |
| `APP_VERSION`        | Vercel (per environment, optional)               | Version reported by `/api/health` |
| `TELEGRAM_BOT_TOKEN` | Vercel, GitHub Actions secrets (M7)              | Telegram bot                      |

Further variables are documented here as they are introduced; the app validates them at startup.
