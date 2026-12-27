# 0015. A shared war calendar, applied when somebody visits

- Status: Accepted
- Date: 2026-12-27

## Context

Officers typed season and war numbers, and every alliance typed the same globals and bans. The game follows a public schedule. Hosting is free only: Vercel Hobby runs cron jobs once a day and GitHub can delay scheduled runs.

## Decision

- Periods, globals and tier bans are hub-wide tables. An alliance's season follows the period with the same number and kind.
- A GitHub Actions job reads the dates from Kabam's announcements; the hub admin can override them.
- Seasons and wars are created by the first visit that finds them due, not by a scheduled job.

## Consequences

- Nothing has to run at the right minute, and a sleeping database is not woken for it.
- A war nobody looked at is not created; numbers still match the game because they come from the calendar.
- Who is in which battlegroup is recorded at that first visit, not at matchmaking time.
- `season_globals` and `season_tier_settings` are no longer used.
