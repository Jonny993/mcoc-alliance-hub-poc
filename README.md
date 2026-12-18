# MCOC Alliance Hub (POC)

A mobile-first web app that helps a _Marvel Contest of Champions_ alliance plan Alliance War: rosters, war maps, defense placement, attack paths, counters and fight videos.

This is a **personal proof of concept**. It is built and maintained by AI agents; a human maintainer reviews and merges every pull request.

> Status: **M1 – Platform** done; next up **M2 – Design system & UI kit**. See the [roadmap](docs/ROADMAP.md).

## Documentation

Everything about the project lives in [`docs/`](docs/README.md).

| Topic                                    | Document                                                    |
| ---------------------------------------- | ----------------------------------------------------------- |
| Where the project is going               | [Roadmap](docs/ROADMAP.md)                                  |
| How the system is built                  | [Architecture overview](docs/architecture/overview.md)      |
| Why it is built that way                 | [Architecture Decision Records](docs/adr/README.md)         |
| How to set up and run the project        | [Getting started](docs/development/getting-started.md)      |
| How the database is managed              | [Database](docs/development/database.md)                    |
| How the app is tested                    | [Testing](docs/development/testing.md)                      |
| How code is written and formatted        | [Coding standards](docs/development/coding-standards.md)    |
| How we work with Git                     | [Git workflow](docs/process/git-workflow.md)                |
| How commits are written                  | [Commit conventions](docs/process/commit-conventions.md)    |
| How versions and changelogs are produced | [Release process](docs/process/release.md)                  |
| Where the app runs                       | [Environments](docs/process/environments.md)                |
| What we learned from the reference app   | [Reverse engineering notes](docs/research/reference-app.md) |
| Rules for AI agents                      | [AGENTS.md](AGENTS.md)                                      |

## Tech stack (planned)

Node.js 26 LTS · TypeScript 6 · pnpm workspaces + Turborepo · Next.js 16 (App Router) · React 19 · Tailwind CSS 4 + shadcn/ui · Storybook · Drizzle ORM · PostgreSQL on Neon · Vercel · ESLint + Prettier · Vitest + Playwright · semantic-release.

The reasoning behind each choice is recorded in the [ADRs](docs/adr/README.md).

## Contributing

1. Every change starts from a GitHub issue that belongs to a milestone.
2. Work happens on `feature/*` or `bugfix/*` branches created from `develop`.
3. Pull requests target `develop`, use a [Conventional Commits](docs/process/commit-conventions.md) title and are squash-merged by the maintainer. Documentation-only pull requests may be merged by the agent once the local checks pass (see [AGENTS.md](AGENTS.md)).
4. Releases are cut by merging `develop` into `main`.

Details: [Git workflow](docs/process/git-workflow.md).

## Legal

_Marvel Contest of Champions_ and all related names and images belong to Marvel and Kabam. This is an unofficial, non-commercial fan project. Game data credits are listed in the data documentation as sources are added.
