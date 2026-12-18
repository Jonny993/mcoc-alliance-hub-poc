# Git workflow

The project follows a lightweight **git flow**.

## Branches

| Branch                   | Purpose                       | Created from | Merges into                    |
| ------------------------ | ----------------------------- | ------------ | ------------------------------ |
| `main`                   | Stable releases, production   | –            | –                              |
| `develop`                | Integration, test environment | –            | `main` (release PR)            |
| `feature/<issue>-<slug>` | New functionality             | `develop`    | `develop`                      |
| `bugfix/<issue>-<slug>`  | Non-urgent fixes              | `develop`    | `develop`                      |
| `hotfix/<issue>-<slug>`  | Urgent production fixes       | `main`       | `main`, then back to `develop` |

Examples: `feature/12-war-map`, `bugfix/31-roster-filter-reset`.

There are no `release/*` branches: a release is a pull request from `develop` to `main` (see [Release process](release.md)).

## Rules

- `main` and `develop` are protected: no direct pushes, no force pushes, conversations must be resolved. `develop` requires linear history (squash merges); `main` accepts the merge commits of release pull requests.
- Every branch refers to an issue; every issue belongs to a milestone.
- One issue per pull request whenever possible.

## Pull requests

1. Title follows [Conventional Commits](commit-conventions.md); it becomes the squash commit message. Release pull requests (`develop` → `main`) are merged with a merge commit instead (see [Release process](release.md)).
2. The body uses the PR template and links the issue with `Closes #<n>`.
3. Code, tests and documentation change together.
4. **Approval = merge.** The maintainer reviews and squash-merges every pull request that changes the app, its data, its tooling or anything testable operationally. Documentation-only pull requests (no behaviour change) may be squash-merged by the agent once the local checks in the PR description pass (CI does not run on pull requests). Agents never merge any other pull request.
5. CI and deployments run **after** the merge (see [Release process](release.md)).
6. Keeping a branch up to date: when `develop` moves and a pull request conflicts, the agent merges `develop` into the PR branch, resolves conflicts, re-runs the local checks and comments the result on the PR.

> Agents act on GitHub through the maintainer's account, so GitHub's "required approvals" setting cannot be used (nobody can approve their own pull request). The maintainer's merge is the approval.

## Issues

- Created from the [roadmap](../ROADMAP.md), only for the milestone that is about to start.
- Use the issue templates (feature or bug).
- Labels: one `type:*`, one or more `area:*`, optional `priority:*` and `status:*`.
