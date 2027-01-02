# Scheduled jobs

Five jobs run on a timer. They are started by [cron-job.org](https://cron-job.org) (free, one call per minute at most, an e-mail when a call fails), not by GitHub: a `schedule:` trigger of GitHub Actions is started late or skipped (in four days the hourly reminder ran 11 times instead of about 96). The workflows keep `workflow_dispatch`, so they can still be started by hand from the Actions tab. See [ADR 0017](../adr/0017-scheduled-jobs-from-cron-job-org.md).

## The jobs

The jobs live in one folder of the maintainer's cron-job.org account. Every job is a `POST` with the notification on failure switched on.

| Job                     | Times (time zone of the job)                          | Calls                                 | Header            |
| ----------------------- | ----------------------------------------------------- | ------------------------------------- | ----------------- |
| Attack reminder         | every hour at minute 17 (Europe/Rome)                 | `/api/reminders/attack` of production | `REMINDER_SECRET` |
| Open wars               | Sunday, Wednesday, Friday 13:05 (America/Los_Angeles) | `/api/calendar/open` of production    | `REMINDER_SECRET` |
| War calendar            | every day 04:23 and 22:23 (Europe/Rome)               | workflow `calendar.yml`               | GitHub token      |
| Weekly champion refresh | Thursday 06:17 (Europe/Rome)                          | workflow `weekly-refresh.yml`         | GitHub token      |
| Neon usage              | every day 08:23 (Europe/Rome)                         | workflow `neon-usage.yml`             | GitHub token      |

- The first two call the app directly, with `Authorization: Bearer <REMINDER_SECRET>` (the value of the app's environment variable, see [notifications](../development/notifications.md#attack-reminder)). The workflows `attack-reminder.yml` and `open-wars.yml` make the same calls and are only a manual fallback.
- The other three call `POST https://api.github.com/repos/Jonny993/mcoc-alliance-hub-poc/actions/workflows/<file>/dispatches` with the headers `Authorization: Bearer <token>`, `Accept: application/vnd.github+json`, `Content-Type: application/json` and the body `{"ref":"develop"}`. A workflow starts from its file on `develop` and checks out `main` by itself where it needs production.
- The time zone of a job is part of its settings, so Rome and Pacific daylight saving are followed by cron-job.org. The matchmaking time of the game is 13:00 Pacific; the job runs 5 minutes later and the app also opens a war when somebody visits it.
- A run of cron-job.org only knows that GitHub accepted the request (`204`). When the workflow itself fails, GitHub's e-mail and the issues the workflows open ("War calendar sync failed", "Weekly champion refresh failed") say so.

## The GitHub token

A fine-grained personal access token, for this repository only, with the permission **Actions: Read and write** (**Metadata: Read-only** is added by GitHub). It can start and stop workflows and nothing else: it cannot read secrets or change code. It expires on **26 December 2027**; GitHub's maximum is one year. Before then, create a new one, put it in the three GitHub jobs (**Edit → Advanced → Headers**, value `Bearer <token>`) and delete the old one. A job that is not accepted by GitHub (`401`) fails and cron-job.org sends an e-mail.

## When something does not run

- A job failed: cron-job.org's history of that job shows the status of every call; a job that fails more than 25 times in a row is switched off (and the e-mail says so).
- Nothing arrived at all: check that the job is still enabled and, for the two app calls, that `REMINDER_SECRET` is the same on Vercel (Production, redeployed) and in the cron-job.org header.
- Start the job by hand with **Test run**, or the workflow from the Actions tab.

Secrets and the token are never written in the repository, in issues or in chat.
