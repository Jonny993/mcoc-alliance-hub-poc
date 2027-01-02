# Agent instructions

Rules for AI agents working on this repository. Read this file and [`docs/README.md`](docs/README.md) before starting any task.

## Roles

- **Maintainer** (human): sets priorities, reviews and merges pull requests. The merge is the approval.
- **Agents**: plan, track and implement the work: issues, branches, code, tests, docs, release pull requests.

## Language

- English everywhere in the repository and on GitHub: code, identifiers, database objects, UI copy, commits, issues, pull requests, docs ([ADR 0010](docs/adr/0010-english-only.md)).
- Conversations with the maintainer may be in Italian.

## Workflow

1. Work only on issues that belong to the current milestone in the [roadmap](docs/ROADMAP.md). Do not start work without an issue.
2. Create issues for a milestone only when it is about to start, using the templates.
3. Branch from `develop`: `feature/<issue>-<slug>` or `bugfix/<issue>-<slug>` ([Git workflow](docs/process/git-workflow.md)).
4. Commit with [Conventional Commits](docs/process/commit-conventions.md).
5. Before opening a pull request, run lint, type-check, tests and build locally and paste the results in the PR description (CI only runs after merge).
6. Open the pull request against `develop` with a Conventional Commits title and `Closes #<issue>`.
7. **Never** push to `main` or `develop`, force-push, or change repository settings.
   - **Documentation-only pull requests** (only `docs/`, `*.md` or other text that does not change how the app or its tooling behaves) may be merged by the agent once the local checks in the PR description pass (CI does not run on pull requests, only after merge). Squash-merge them into `develop`.
   - **Everything else** is merged by the maintainer only. This includes any change that can be tested operationally (app code, UI, database, CI, dependencies, configuration). The maintainer's merge is the approval.
   - When the maintainer asks to "merge" without further detail, it means **updating the pull request branch with `develop`** (merge `develop` into the branch, resolve conflicts, re-run checks).
   - If the maintainer explicitly asks an agent to merge a non-documentation pull request, ask for confirmation first.
8. Before every commit, review `git status` and the staged diff; stage only files that belong to the change.
9. Update documentation in the same pull request as the change. A new significant decision requires a new ADR.

## Screenshot import

A change to `packages/roster-import` runs `pnpm import:check` before the pull request and reports the summary. The pictures are private (`.data/import-cases/`, never committed); how to use it is in the [package README](packages/roster-import/README.md#checking-old-cases).

## UI components

- **Reuse first.** Build every page and feature from the existing components in `packages/ui` ([UI package](docs/development/ui.md)). Before writing any UI, look for the component, or the screen, that already does the job.
- **Something new starts in the library.** If nothing fits, add the component to `packages/ui` first (with its story, test and docs entry), then use it from the feature.
- **Dialogs keep their actions in sight.** A dialog is `DialogHeader`, `DialogBody` and `DialogFooter` (inside a `DialogForm` when it submits), or `FormDialog` / `ConfirmDialog`; a side panel is `PanelHeader`, `PanelBody` and `PanelFooter`. Only the body scrolls: the title, the close button and the action buttons never leave the screen. Do not lay out a dialog by hand.
- **Add, edit and remove buttons** are `ActionButton`: icon alone on phone (add is a plus in a circle), icon and label from the tablet up. Dialog footers keep their words.
- **Every release adds a "What's new" entry** in `apps/web/src/features/whats-new/releases.ts` (plain words for players, even for a release of fixes); see [What's new](docs/development/whats-new.md).
- **Follow the design skill.** Before any UI work read [`.claude/skills/mcoc-ui-design/SKILL.md`](.claude/skills/mcoc-ui-design/SKILL.md): token-only colours and type sizes, mobile checks with screenshots, and the maintainer's UX rules.
- **Extend, do not copy.** If a component almost fits, widen that component so it serves every case. Never create a second version of it in a feature folder.

## Safety

- Never write secrets in code, issues, pull requests, logs or chat. Reference them by name.
- Never run end-to-end tests, browser tours, load tests or repeated runs against Neon or production: they use up the Free allowance and stop the database. Use a [local Postgres](docs/development/testing.md#the-database-of-a-test-run).
- Database schema changes go through Drizzle migrations; never edit the `production` Neon branch by hand.
- Keep dependencies on their latest stable versions compatible with the toolchain (see [ADR 0005](docs/adr/0005-node-26-and-typescript-6.md)).
- Game assets and community data must keep their source attribution and are never redistributed.

## Definition of done

- Acceptance criteria of the issue are met.
- Tests cover the new behaviour.
- Lint, type-check, tests and build pass locally.
- Docs are updated.
- UI is mobile-first and uses `packages/ui` components (from M2).
