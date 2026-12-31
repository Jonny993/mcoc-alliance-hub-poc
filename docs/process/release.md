# Release process

## Principles

- Nothing runs or deploys before the maintainer merges.
- Versions and changelogs come only from `main`.
- Versioning is fully automatic, based on [Conventional Commits](commit-conventions.md).

## Flow

```
feature/* ──PR──▶ develop ──(merge)──▶ CI + deploy to test
                     │
                     └──release PR──▶ main ──(merge)──▶ CI + semantic-release + deploy to production
```

1. Feature pull requests are squash-merged into `develop`. GitHub Actions runs lint, type-check, tests and build; Vercel deploys the test environment.
2. At the end of a milestone (or when needed) an agent opens a **release pull request** from `develop` to `main`, titled `chore(release): <milestone>`, listing the changes.
3. The maintainer merges it with **"Create a merge commit"** (not squash). semantic-release reads the individual commits that reach `main`; a squash would collapse them into one `chore(release)` commit and no version would be released. The merge commit also keeps `develop` and `main` from diverging. On `main`, GitHub Actions runs the checks, then **semantic-release**:
   - calculates the next version from the commits since the last tag;
   - creates the git tag `vX.Y.Z`;
   - publishes a **GitHub Release** whose notes are the changelog for that version.
4. Vercel deploys production from `main`.

## CI workflow

`.github/workflows/ci.yml` runs on every push to `develop` and `main` (that is, after a merge) and can be started manually:

1. **checks** – format, lint, type-check, unit tests, build.
2. **migrate** – on `main`, first [backs up the production database](backup.md) and stops if that fails; then applies database migrations to the Neon branch of the matching GitHub environment.
3. **e2e** – Playwright on mobile and desktop projects against a production build and a [throwaway Postgres](../development/testing.md#the-database-of-a-test-run) inside the job, never Neon; `/api/health` must report `ok`. The HTML report is uploaded when tests fail.
4. **deployment** – waits for Vercel; on `main` it then reads production's `/api/health` and sign-in page, without writing anything.

`.github/workflows/neon-usage.yml` checks production's Neon allowance (started every day by [cron-job.org](scheduled-jobs.md)) and fails, so that GitHub sends an e-mail, at 60% of the monthly transfer or compute hours.

Runs for the same branch are queued, never cancelled, so migrations are not interrupted.

## Changelog

Every version on `main` has its changelog in the corresponding [GitHub Release](https://github.com/Jonny993/mcoc-alliance-hub-poc/releases), grouped by type (Features, Bug Fixes, Performance…).

semantic-release does **not** commit a `CHANGELOG.md` or a version bump back to `main`: `main` is protected without bypass, and keeping it read-only for automation is intended.

## Configuration

- `release.config.js`: branch `main`, tag format `vX.Y.Z`, plugins `commit-analyzer` and `release-notes-generator` (Conventional Commits preset) and `github` (no comments or labels on issues and pull requests).
- The `release` job of `.github/workflows/ci.yml` runs only on `main`, after `migrate`, `e2e` and `deployment` succeed, with the workflow's `GITHUB_TOKEN` (`contents: write`).
- Release notes list Features, Bug Fixes, Performance improvements and Reverts; `docs`, `ci`, `test`, `chore`… commits do not trigger a release on their own and are not listed.

## First release

While no `v*` tag exists, the `release` job creates a **local-only** `v0.0.0` tag on the initial commit before running semantic-release, so the first version is `v0.1.0` instead of `v1.0.0`. The baseline tag is never pushed.

## Repository settings required

| Setting                                              | Value | Why                                                  |
| ---------------------------------------------------- | ----- | ---------------------------------------------------- |
| General → Pull Requests → Allow merge commits        | On    | Release pull requests are merged with a merge commit |
| General → Pull Requests → Allow squash merging       | On    | Feature pull requests into `develop`                 |
| Branch protection `main` → Require linear history    | Off   | Merge commits must be accepted on `main`             |
| Branch protection `develop` → Require linear history | On    | `develop` keeps one squash commit per pull request   |

## Versioning

- Starts at `v0.1.0` while the POC is incomplete; `v1.0.0` marks POC success (end of M6).
- No pre-releases from `develop`.
