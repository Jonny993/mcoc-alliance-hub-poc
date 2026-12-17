# 0008. Git flow, Conventional Commits and semantic-release

- Status: Accepted
- Date: 2026-12-17

## Context

AI agents do the work; the maintainer approves by merging. Every version that reaches `main` needs a changelog. CI and deployments must run only after the maintainer's approval.

## Decision

- Git flow branches: `main`, `develop`, `feature/*`, `bugfix/*`, `hotfix/*` ([Git workflow](../process/git-workflow.md)).
- Conventional Commits for commits and pull request titles; squash merges.
- semantic-release on `main` only: tag + GitHub Release notes as the changelog, no commits back to `main`.
- GitHub Actions trigger on `push` to `develop` and `main` (i.e. after merge), not on pull requests.

## Consequences

- Pull requests are not checked by CI before merge; agents must run lint, type-check, tests and build locally and report results in the PR description.
- The changelog lives in GitHub Releases rather than a `CHANGELOG.md` file.
