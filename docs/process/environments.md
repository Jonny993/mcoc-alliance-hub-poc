# Environments

| Environment  | Git branch              | Hosting                       | Database (Neon branch)                                  |
| ------------ | ----------------------- | ----------------------------- | ------------------------------------------------------- |
| Production   | `main`                  | Vercel production             | `production` (`br-bold-shape-bgevax8j`)                 |
| Test         | `develop`               | Vercel preview (branch alias) | `develop` (`br-green-boat-bg4w0cgx`)                    |
| Feature work | `feature/*`, `bugfix/*` | Not deployed                  | Short-lived Neon branches created and deleted by agents |
| Local        | any                     | `pnpm dev`                    | A personal Neon branch                                  |

Neon project: `blue-queen-34785208` (region `aws-eu-central-1`, PostgreSQL 18).

## Deployment rules

- Vercel builds only `main` and `develop`. Other branches are skipped through the project's _Ignored Build Step_:
  ```bash
  if [ "$VERCEL_GIT_COMMIT_REF" = "main" ] || [ "$VERCEL_GIT_COMMIT_REF" = "develop" ]; then exit 1; else exit 0; fi
  ```
- Database migrations are applied to `develop` after a merge into `develop`, and to `production` after a merge into `main`.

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
