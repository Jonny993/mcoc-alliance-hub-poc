# 0017. Scheduled jobs start from cron-job.org

- Status: Accepted
- Date: 2026-12-31

## Context

The app has five timed jobs: the attack reminder (hourly), opening the wars (three times a week), reading the war calendar (twice a day), the weekly champion refresh and the check of the Neon allowance. Hosting is free only. Vercel Hobby runs a cron job once a day, and GitHub Actions `schedule:` triggers are started late or not at all: in four days the hourly reminder ran 11 times instead of about 96 and a war opening was hours late.

## Decision

- cron-job.org (free, one call per minute at most, jobs in a time zone, an e-mail on failure) starts all five. The reminder and the war opening are calls to the app; the other three start the existing workflow with GitHub's `workflow_dispatch` API and a token that can only run workflows of this repository.
- The `schedule:` triggers of the workflows are removed. The workflows stay, with `workflow_dispatch`, as a manual fallback.
- The app does not rely on the exact minute: a war opens when somebody visits ([0015](0015-war-calendar-shared-and-applied-on-visit.md)), and a reminder claims its players in one statement, so two calls never send twice.

## Consequences

- The jobs are configured outside the repository, so they are described in [Scheduled jobs](../process/scheduled-jobs.md); the setup is one folder of five jobs.
- The GitHub token expires after at most a year and must be renewed by hand.
- Another service in the chain: the app does not stop when it is down, but reminders and openings wait for the next call or a visit.
