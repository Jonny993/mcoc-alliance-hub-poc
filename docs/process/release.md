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
2. At the end of a milestone (or when needed) an agent opens a **release pull request** from `develop` to `main`, listing the changes.
3. The maintainer merges it. On `main`, GitHub Actions runs the checks, then **semantic-release**:
   - calculates the next version from the commits since the last tag;
   - creates the git tag `vX.Y.Z`;
   - publishes a **GitHub Release** whose notes are the changelog for that version.
4. Vercel deploys production from `main`.

## Changelog

Every version on `main` has its changelog in the corresponding [GitHub Release](https://github.com/Jonny993/mcoc-alliance-hub-poc/releases), grouped by type (Features, Bug Fixes, Performance…).

semantic-release does **not** commit a `CHANGELOG.md` or a version bump back to `main`: `main` is protected without bypass, and keeping it read-only for automation is intended.

## Versioning

- Starts at `v0.1.0` while the POC is incomplete; `v1.0.0` marks POC success (end of M6).
- No pre-releases from `develop`.
