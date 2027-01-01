# Roadmap

The goal of this proof of concept (POC) is to rebuild the core of an Alliance War planning tool for _Marvel Contest of Champions_ and improve on it. The POC is **successful** when an alliance can plan a full war in the app (end of **M6**).

Each milestone maps to a GitHub milestone. Issues are created only for the milestone that is about to start, so the backlog reflects real, near-term work.

| #     | Milestone                      | Status  |
| ----- | ------------------------------ | ------- |
| M0    | Docs & governance              | Done    |
| M1    | Platform                       | Done    |
| M2    | Design system & UI kit         | Planned |
| M3    | Game data                      | Planned |
| M4    | Accounts & alliances           | Next    |
| M5    | Rosters                        | Planned |
| M6    | War planning (**POC success**) | Parked  |
| M7    | Counters & fight videos        | Planned |
| M8    | Beyond the reference app       | Planned |
| Spike | Game assets extraction         | Parked  |

Order of work: M4 and M5 come before M6. The war planner needs the alliance members and their rosters, so it is parked until both exist. War pull request [#47](https://github.com/Jonny993/mcoc-alliance-hub-poc/pull/47) stays a draft until then.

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

**Goal:** an alliance of 30 members, split into 3 groups of 10, that people can join by invite after signing in.

**Alliance and members (no accounts yet)**

- An alliance has up to 30 members, in 3 groups of 10 (one group per person)
- Members are first entered locally by the admin, with no email. Each member has one field: the in-game name
- Admin page `/admin` to create the alliance, add members and assign groups (local only at first, #48)

**Accounts and invites**

- Authentication with self-hosted Better Auth and social sign-in (Discord, Google, Telegram), no email for now ([ADR 0012](adr/0012-better-auth-with-social-login.md), [setup](development/authentication.md))
- Users can join an alliance only if the alliance exists and they accepted an invite link
- Invite links are created by the admin and expire
- Account linking: the admin panel lists local members and registered accounts (with email). The admin merges them by hand. A local member becomes the account that registers with that person's identity

**Roles**

- `admin`: the account that owns the alliance (the creator); sees and manages everything. It is not a member role: the admin takes none of the 30 seats and needs no group. An admin who also plays has a normal member row too
- `officer`: plans the war
- `member`: reads decisions and cannot change anything except their own roster (M5)

**Exit criteria:** an admin creates an alliance, adds its 30 members in 3 groups, sends an invite link, and a member who accepts it signs in and sees the alliance.

## M5 – Rosters

**Goal:** every member keeps their roster up to date quickly from a phone.

- Roster entries: champion, stars, rank, ascension, signature level
- The roster is personal: each member manages their own. Admins and officers can view members' rosters; where is still open (probably inside `/admin`)
- Filters by member, stars, rank, ascension, class
- In-app [guide and Battle Deck screenshot tutorial](development/guide.md) (#163)
- Fast bulk entry
- Research spike: add a roster by uploading screenshots (image recognition). Free and open-source tools only, built as a reusable module. Results documented before any build ([research note](research/roster-import-from-screenshots.md))

**Exit criteria:** all members of a test alliance have their rosters in the app.

## M6 – War planning (POC success)

**Goal:** plan a full Alliance War.

- Seasons and wars, Classic 50-node map, three battlegroups
- **Defense first** ([#93](https://github.com/Jonny993/mcoc-alliance-hub-poc/issues/93)): the attack phase must exclude champions already on defense, so defense placement is built before attack
- Defense placement with defender diversity check
- Attack paths and node assignments per player (after defense) ([#102](https://github.com/Jonny993/mcoc-alliance-hub-poc/issues/102))
- "My fights" view per player
- Copyable chat message summarising each player's assignments

**Requirements agreed on 2026-12-18:**

- **Tier when opening a war.** The war asks for its tier (season or off-season). It is pre-filled from the previous war and can be changed before confirming.
- **Node lists per tier.** The node lists differ slightly between tiers. Map them once from online sources (mcoc.gg and the MCOC wiki on Fandom), store them in the codebase and reuse them. Opening a war with a tier loads its nodes.
- **Dependencies.** Needs members (M4) and rosters (M5).
- **Defense rules (2026-12-19).** Defense is planned per battlegroup (they can differ): 50 nodes, 10 members with 5 defenders each, chosen and placed by an officer. Only that group's members are offered, only the highest rarity of each champion, and never a champion the member already has on defense. Duplicate champions in a group are shown in red and need a confirmation to save (50 unique defenders per group earn full participation points). The result is exported as an image for the members who place the defenders in the game.
- **Seasons (2026-12-19).** Wars belong to a numbered season (an off season is a season of its own). The defense is per season, the globals (attack and defense buff sets, applied by champion tag) too; starting a season copies both from the previous one. The tier is given per war when it opens.
- **Bans (attack phase only).** Global bans that depend on the tier (3 at tier 1) plus up to 5 bans of the opposing alliance per war, and a list of ban-immune attackers. Banned champions cannot be used in attack.
- **Counter search (later).** A counter search lists only members who have the champion and do not have it on defense.
- **Later, separate issues.** Upload one template file with the three group maps and the defender placement, loaded onto the three war maps. Counters stay manual for now; the counter suggestion algorithm comes later (M7).

**Exit criteria:** a real war is planned in the app end to end.

## M7 – Counters & fight videos

**Goal:** keep alliance knowledge in one place.

- Alliance counters per defender and node, entered by hand
- Counter suggestion algorithm (later), feeding suggested counters into the same screen
- Fight videos: members keep them on YouTube, the app stores only the link with the node and the fight and shows the video in the app with the plain YouTube player, no library (no video storage on our side; no Telegram bot, see [ADR 0016](adr/0016-fight-videos-on-youtube-without-a-telegram-bot.md)). Built: [Fight videos](development/fight-videos.md)

## M8 – Beyond the reference app

Candidate improvements, to be prioritised after M6:

- Real-time collaborative planning with presence
- History and undo for plans and defenses
- Suggested attack paths from rosters, counters and videos
- Post-war statistics
- PWA install (done, [#161](https://github.com/Jonny993/mcoc-alliance-hub-poc/issues/161)) and push notifications ([#230](https://github.com/Jonny993/mcoc-alliance-hub-poc/issues/230), [how they work](development/notifications.md))
- Seasons, off seasons and wars open by themselves from the game calendar ([#235](https://github.com/Jonny993/mcoc-alliance-hub-poc/issues/235), [how it works](development/war-calendar.md))
- Guided onboarding tour of the first steps, on the real screens ([#166](https://github.com/Jonny993/mcoc-alliance-hub-poc/issues/166))
- Internationalisation: Italian next to English ([#164](https://github.com/Jonny993/mcoc-alliance-hub-poc/issues/164))

## Spike – Game assets extraction

A time-boxed, personal-use experiment to check whether champion images and data can be read from the game client files offline. Results are documented; nothing extracted is redistributed. Parked until after M6.
