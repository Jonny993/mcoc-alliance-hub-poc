# Documentation

Index of the project documentation. Keep this page in sync when a document is added, moved or removed.

## Product

- [Roadmap](ROADMAP.md) – milestones, goals and exit criteria

## Architecture

- [Overview](architecture/overview.md) – system context, monorepo layout, main building blocks
- [Architecture Decision Records](adr/README.md) – why things are the way they are

## Design

- [Design](design/README.md) – Claude Design canvas, themes, screen inventory and generators

## Development

- [Getting started](development/getting-started.md) – prerequisites, setup, workspace scripts
- [Database](development/database.md) – Neon branches, migrations, naming conventions
- [UI package](development/ui.md) – `@mcoc/ui`: tokens, themes, Tailwind utilities, components, Storybook
- [Authentication](development/authentication.md) – Better Auth, Discord/Google/Telegram setup, invites, admin
- [Notifications](development/notifications.md) – the list, push on phones, who receives what, VAPID keys (#230)
- [Activity log](development/activity-log.md) – visits, changes and who is online, for the hub admin (#283)
- [War calendar](development/war-calendar.md) – seasons and wars that open by themselves, attack times, the daily sync (#235)
- [Game data](development/game-data.md) – `@mcoc/game-data`: champion import from the MCOC Wiki
- [Prestige](development/prestige.md) – how prestige is computed, the data it needs and the weekly import (#200)
- [Guide and tutorials](development/guide.md) – `/guide`, the Battle Deck tutorial, its pictures and the per-account flag (#163)
- [War defense](development/war-defense.md) – seasons, `/defense` per battlegroup, globals, image export (#93)
- [Fight videos](development/fight-videos.md) – YouTube videos per defender, node, season and counter, played in the app (#322)
- [What's new](development/whats-new.md) – the sheet with what a release brought, one entry per release (#338)
- [War attack](development/war-attack.md) – wars with tier, bans, `/war` per battlegroup, attacker assignments (#102)
- [Testing](development/testing.md) – Vitest unit tests, Playwright end-to-end tests
- [Coding standards](development/coding-standards.md) – ESLint, Prettier, TypeScript rules and conventions

## Process

- [Git workflow](process/git-workflow.md) – branches, pull requests, approvals
- [Commit conventions](process/commit-conventions.md) – Conventional Commits rules
- [Release process](process/release.md) – semantic-release, versions, changelog
- [Environments](process/environments.md) – Vercel and Neon environments
- [Scheduled jobs](process/scheduled-jobs.md) – the jobs that run on a timer, started by cron-job.org
- [Backup and restore](process/backup.md) – production backup before every release, and how to restore it

## Research

- [Reference app](research/reference-app.md) – reverse engineering notes on MCOC Alliance Hub
- [Roster import from screenshots](research/roster-import-from-screenshots.md) – options, recommendation and next step for image recognition (#54)
- [Roster import from the My Champions screen](research/roster-import-my-champions-screen.md) – second screen, what it shows and how it is combined with the Battle Deck (#82)

## Writing documentation

- English only.
- One topic per file; link instead of duplicating.
- Update docs in the same pull request as the change they describe.
- A new significant decision gets a new ADR (see [ADR README](adr/README.md)).
