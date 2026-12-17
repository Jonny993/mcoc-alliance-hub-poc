# Commit conventions

Commits and pull request titles follow [Conventional Commits 1.0](https://www.conventionalcommits.org/en/v1.0.0/). They drive automatic versioning and the changelog.

## Format

```
<type>(<optional scope>): <short summary in imperative mood>

<optional body>

<optional footer, e.g. Closes #12 or BREAKING CHANGE: ...>
```

## Types

| Type       | Use for                               | Version bump |
| ---------- | ------------------------------------- | ------------ |
| `feat`     | A new user-facing feature             | minor        |
| `fix`      | A bug fix                             | patch        |
| `perf`     | A performance improvement             | patch        |
| `refactor` | Code change with no behaviour change  | –            |
| `docs`     | Documentation only                    | –            |
| `test`     | Tests only                            | –            |
| `build`    | Build system, dependencies            | –            |
| `ci`       | CI/CD configuration                   | –            |
| `chore`    | Anything else (tooling, housekeeping) | –            |
| `style`    | Formatting only                       | –            |

A `!` after the type (`feat!:`) or a `BREAKING CHANGE:` footer produces a **major** version.

## Scopes

Use the workspace or feature name: `web`, `ui`, `db`, `bot`, `game-data`, `war`, `roster`, `alliance`, `catalog`, `deps`, `release`.

## Examples

```
feat(war): add defense placement for battlegroup 1
fix(roster): keep filters when switching member
docs: add release process
ci: run semantic-release on main
```

## Enforcement

From M1, `commitlint` runs on every local commit through a `husky` hook. Pull requests are squash-merged, so the **PR title** must also follow these rules.
