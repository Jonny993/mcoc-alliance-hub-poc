# Roadmap

The goal of this proof of concept (POC) is to rebuild the core of an Alliance War planning tool for _Marvel Contest of Champions_ and improve on it. The POC is **successful** when an alliance can plan a full war in the app (end of **M6**).

Each milestone maps to a GitHub milestone. Issues are created only for the milestone that is about to start, so the backlog reflects real, near-term work.

| #     | Milestone                      | Status  |
| ----- | ------------------------------ | ------- |
| M0    | Docs & governance              | Done    |
| M1    | Platform                       | Done    |
| M2    | Design system & UI kit         | Planned |
| M3    | Game data                      | Planned |
| M4    | Accounts & alliances           | Planned |
| M5    | Rosters                        | Planned |
| M6    | War planning (**POC success**) | Planned |
| M7    | Counters & Telegram videos     | Planned |
| M8    | Beyond the reference app       | Planned |
| Spike | Game assets extraction         | Parked  |

---

## M0 – Docs & governance

**Goal:** agree on how the project is built and run before writing code.

- Documentation structure, roadmap, architecture overview
- ADRs for the decisions taken so far
- Git flow, Conventional Commits, release and environment docs
- Issue and PR templates, agent instructions

**Exit criteria:** docs merged into `develop`; M1 issues created.

## M1 – Platform

**Goal:** an empty but production-grade monorepo that builds, tests, releases and deploys.

- pnpm workspaces + Turborepo, Node.js 26 LTS, TypeScript 6
- `apps/web` Next.js 16 skeleton with a health page
- `packages/db` with Drizzle ORM and migrations against Neon branches
- Shared config packages (TypeScript, ESLint, Prettier)
- Validated environment variables
- Vitest (unit) and Playwright (end-to-end) wired up
- commitlint + husky
- GitHub Actions running after merge on `develop` and `main`
- semantic-release on `main` with a changelog per version
- Vercel deployments for `develop` and `main`

**Exit criteria:** a merge to `develop` deploys the test environment; a merge to `main` produces a tagged GitHub Release with notes and deploys production.

## M2 – Design system & UI kit

**Goal:** a reusable, mobile-first component library before any feature screen.

- Two or three visual directions as mockups; the maintainer picks one
- Design tokens (color, typography, spacing, radius, elevation), dark theme by default
- `packages/ui` built on shadcn/ui (Radix + Tailwind CSS 4)
- Storybook as living documentation, mobile viewport by default
- Accessible primitives: button, input, select, dialog, sheet, tabs, toast, table, card…
- App shell: bottom navigation on mobile, sidebar on desktop, contextual header
- Domain components: champion card, class/star/rank badges, map node, champion picker

**Exit criteria:** Storybook published; app shell used by `apps/web`.

## M3 – Game data

**Goal:** a champion and relic catalog without manual data entry.

- Catalog schema: champions, classes, tags, abilities, immunities, synergies, relics, war map nodes
- Ingestion pipeline (`packages/game-data`) from community sources with caching and per-record source attribution
- Semi-automatic import for new champions (paste or screenshot → structured draft → review)
- Champion images
- Catalog browsing and search in the app

**Exit criteria:** full current champion list available in the app with classes and images.

## M4 – Accounts & alliances

**Goal:** people can sign in and organise an alliance.

- Authentication
- Create alliance and members without accounts first (admin page, #48); the admin enters the 30 players (in-game and Telegram name) in 3 groups of 10
- Create alliance, invite members with expiring links
- Roles: leader, officer, member; planner flag per battlegroup
- Battlegroup (BG) assignment

**Exit criteria:** a leader can invite members and assign them to BGs.

## M5 – Rosters

**Goal:** every member keeps their roster up to date quickly from a phone.

- Roster entries: champion, stars, rank, ascension, signature level
- Filters by member, stars, rank, ascension, class
- Fast bulk entry

**Exit criteria:** all members of a test alliance have their rosters in the app.

## M6 – War planning (POC success)

**Goal:** plan a full Alliance War.

- Seasons and wars, Classic 50-node map, three battlegroups
- Defense placement with defender diversity check
- Attack paths and node assignments per player
- "My fights" view per player
- Copyable chat message summarising each player's assignments

**Exit criteria:** a real war is planned in the app end to end.

## M7 – Counters & Telegram videos

**Goal:** keep alliance knowledge in one place.

- Alliance counters per defender and node
- Telegram bot: members send fight videos, the bot stores Telegram `file_id`s, the app opens the bot chat to replay a video (no video storage on our side)

## M8 – Beyond the reference app

Candidate improvements, to be prioritised after M6:

- Real-time collaborative planning with presence
- History and undo for plans and defenses
- Suggested attack paths from rosters, counters and videos
- Post-war statistics
- PWA install and push notifications

## Spike – Game assets extraction

A time-boxed, personal-use experiment to check whether champion images and data can be read from the game client files offline. Results are documented; nothing extracted is redistributed. Parked until after M6.
