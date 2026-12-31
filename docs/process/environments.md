# Environments

| Environment  | Git branch              | Hosting                       | Database (Neon branch)                                  |
| ------------ | ----------------------- | ----------------------------- | ------------------------------------------------------- |
| Production   | `main`                  | Vercel production             | `production` (`br-weathered-star-bhxleqq4`)             |
| Test         | `develop`               | Vercel preview (branch alias) | `develop` (`br-green-boat-bg4w0cgx`)                    |
| Feature work | `feature/*`, `bugfix/*` | Not deployed                  | Short-lived Neon branches created and deleted by agents |
| Local        | any                     | `pnpm dev`                    | A personal Neon branch                                  |

Neon projects (region `aws-eu-central-1`, PostgreSQL 18): production is alone in `mcoc-alliance-hub-poc-prod` (`broad-glade-50526994`), everything else is in `mcoc-alliance-hub-poc` (`blue-queen-34785208`). The Free plan limits count per project.

## Deployment rules

- Vercel project root directory: `apps/web`. Build settings live in [`apps/web/vercel.json`](../../apps/web/vercel.json):
  - `installCommand` pins pnpm 12 (`npx --yes pnpm@12.29.0 install --frozen-lockfile`); Vercel would otherwise pick pnpm 9/10 from the lockfile format.
  - `ignoreCommand` builds only `main` and `develop`; every other branch is skipped.
  - `regions` runs the functions in Frankfurt (`fra1`), next to the database. In another region every query pays the round trip.
- Node.js 26 is Vercel's default and matches `engines`.
- `main` is the Vercel **production branch**; `develop` deploys as a preview with a stable branch URL.
- Database migrations, then the champion import, run in GitHub Actions after the merge, in parallel with the Vercel build. A schema change that the new code needs can therefore be live a few seconds after the code. Acceptable for the POC; moving deployments into the CI after `migrate` is a future improvement.

## Deployment guarantee

Vercel deploys on push, but it can miss one without reporting anything. The `Vercel deployment` job of the CI workflow waits for the `Vercel` commit status of the pushed commit. If none appears within 4 minutes it calls the branch deploy hook. The job fails when no successful deployment is reported; create it by hand with **Deployments → … → Create Deployment**.

## Vercel setup (maintainer, once)

1. **Add New → Project → Import** `Jonny993/mcoc-alliance-hub-poc` (grant the Vercel GitHub App access to this repository only).
2. **Root Directory:** `apps/web`. Framework, install and build commands come from `vercel.json`; leave the overrides off.
3. **Environment Variables** (before the first deploy):
   - `DATABASE_URL` for **Production**: connection string of the Neon branch `production`.
   - `DATABASE_URL` for **Preview**, limited to the branch `develop`: connection string of the Neon branch `develop`.
4. **Deploy**, then **Settings → Environments → Production → Branch Tracking**: set the production branch to `main`.
5. Redeploy `develop` and open `https://<develop-branch-url>/api/health`: it must answer `"status":"ok"`.

6. **Settings → Git → Deploy Hooks**: create one hook for `develop` and one for `main`. Save each URL in GitHub as the secret `VERCEL_DEPLOY_HOOK` of the matching environment (below). A hook URL can start deployments, so treat it as a secret.

## GitHub Actions environments

The CI workflow uses two GitHub environments, created by the maintainer in **Settings → Environments**:

| GitHub environment | Used for pushes to | Secret `DATABASE_URL` points to |
| ------------------ | ------------------ | ------------------------------- |
| `develop`          | `develop`          | Neon branch `develop`           |
| `production`       | `main`             | Neon branch `production`        |

## Secrets

Secrets never appear in issues, pull requests, chat or logs.

| Name                                    | Where                                                                                           | Purpose                                                            |
| --------------------------------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `DATABASE_URL`                          | Vercel (per environment), GitHub Actions secrets                                                | PostgreSQL connection string                                       |
| `VERCEL_DEPLOY_HOOK`                    | GitHub Actions secrets (per environment)                                                        | Starts a deployment Vercel missed                                  |
| `NEON_API_KEY`                          | GitHub Actions secrets (`production` only)                                                      | [Backup](backup.md) before release                                 |
| `APP_VERSION`                           | Vercel (per environment, optional)                                                              | Version reported by `/api/health`                                  |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` | Vercel (a pair per environment)                                                                 | [Push notifications](../development/notifications.md#setup)        |
| `REMINDER_SECRET`                       | Vercel (production), GitHub Actions secrets (`production`), the header of two cron-job.org jobs | [Attack reminder](../development/notifications.md#attack-reminder) |
| GitHub token for cron-job.org           | cron-job.org (three jobs), expires 26 December 2027                                             | [Scheduled jobs](scheduled-jobs.md#the-github-token)               |

The end of the **Settings** page shows the running build (branch, short commit and build date), so after a merge you can check that the new deployment is live. It reads Vercel's `VERCEL_GIT_COMMIT_*` variables and says `local` elsewhere.

Further variables are documented here as they are introduced; the app validates them at startup.
