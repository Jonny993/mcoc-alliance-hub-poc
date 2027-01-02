# 0015. A shared war calendar, applied when somebody visits

- Status: Accepted
- Date: 2026-12-27

## Context

Officers typed season and war numbers, and every alliance typed the same globals and bans. The game follows a public schedule. Hosting is free only: Vercel Hobby runs cron jobs once a day and GitHub can delay scheduled runs.

## Decision

- Periods, globals and tier bans are hub-wide tables. An alliance's season follows the period with the same number and kind.
- A GitHub Actions job reads the dates from Kabam's announcements; the hub admin can override them.
- Seasons and wars are created by a call at matchmaking time (GitHub Actions at first, cron-job.org since [0017](0017-scheduled-jobs-from-cron-job-org.md)). The first visit that finds them due does the same, because scheduled runs can be late and only production has them.

## Consequences

- Nothing has to run at the right minute: a late run only delays the war until the run or a visit.
- Numbers match the game because they come from the calendar, not from how many wars were opened.
- Who is in which battlegroup is recorded when the war is created.
- `season_globals` and `season_tier_settings` are no longer used.
