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

Git hooks are installed automatically by `pnpm install` (husky, `prepare` script):

| Hook         | Runs                                    | Effect                                                                                                                         |
| ------------ | --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `commit-msg` | `commitlint` (`commitlint.config.js`)   | Rejects messages that are not Conventional Commits, use an unknown scope, start with a capital letter or exceed 100 characters |
| `pre-commit` | `lint-staged` (`lint-staged.config.js`) | Formats staged files with Prettier and fixes them with ESLint; the commit fails on remaining lint errors                       |

Allowed scopes are listed in `commitlint.config.js`; add a new scope there when a new workspace or feature area is introduced.

Pull requests are squash-merged, so the **PR title** must also follow these rules.
