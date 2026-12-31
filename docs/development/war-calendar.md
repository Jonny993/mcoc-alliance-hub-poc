# War calendar

Seasons, off seasons and wars open by themselves. What the game decides is stored once for all alliances; each alliance only says which wars it plays.

## The game's schedule

| What                          | Value                                                      |
| ----------------------------- | ---------------------------------------------------------- |
| War days                      | Wednesday, Friday, Sunday                                  |
| Matchmaking opens             | 13:00 Pacific time (22:00 in Rome, 21:00 in the DST weeks) |
| Finding the opponent          | Up to 4 hours                                              |
| Attack                        | 44 hours                                                   |
| Usual off season, then season | 2 weeks, then 4                                            |

The 44 hours come from [Kabam's post on persistent placement](https://forums.playcontestofchampions.com/en/discussion/340885/introducing-alliance-wars-persistent-placement); days and times were confirmed by the maintainer from the game. Code: `packages/game-data/src/calendar`.

## Shared by every alliance

| Table                | Holds                                            |
| -------------------- | ------------------------------------------------ |
| `game_periods`       | Seasons and off seasons with their dates         |
| `game_globals`       | Attack and defense globals of a period           |
| `game_tier_settings` | Fixed bans and ban-immune champions of each tier |

They are edited in **Game settings**. A new period starts with a copy of the previous globals and bans.

An off season is stored with the number of the season it follows and shown as Kabam calls it: the off season after 71 is **Pre-Season 72**.

## Where the dates come from

The workflow `calendar.yml`, started twice a day by cron-job.org ([Scheduled jobs](../process/scheduled-jobs.md)), runs `pnpm --filter @mcoc/game-data import:calendar` (`--dry-run` prints without writing). It reads the "Alliance War Season N" posts of playcontestofchampions.com through its WordPress API.

- A date typed by the hub admin (`manual`) is never overwritten.
- While an announcement is missing, periods are filled 45 days ahead at the usual lengths (`estimated`).
- When the posts cannot be read the run fails and opens the issue **War calendar sync failed**.
- It runs for `develop`, and also for `production` when the repository variable `WEEKLY_REFRESH_PRODUCTION` is `true`.

## Opening

cron-job.org calls `POST /api/calendar/open` on war days at 13:05 Pacific, just after matchmaking time, with the secret of the attack reminder (`REMINDER_SECRET`); it calls production only. The workflow `open-wars.yml` makes the same call by hand. A call can still be late, and develop has none, so the first visit to the war, defense or season page after matchmaking starts does the same (`apps/web/src/features/calendar/sync.ts`):

1. A period that began closes the alliance's season and opens the next one, with the defense copied.
2. If the alliance plays that kind of war (**War season → Wars we play**), the war of the current matchmaking time is added, with the tier of the previous one. Its number is its place in the period, or the one after the latest war of the season when that is higher. The "Open war" button and the empty war page use the same rule (`warNumber` in `features/calendar/numbering.ts`): the button proposes the number of the war on now, and the page says when the next one opens by itself.
3. Each matchmaking time is used once: a deleted war does not come back.

A season typed ahead of the calendar is left alone and flagged on the season page.

## Attack times

`wars.attack_started_at`, `wars.attack_ends_at` and `wars.attack_ends_confirmed` are the only source; the [attack reminder](notifications.md) reads the first two.

- A war opened by the calendar already has an end: the usual one of the alliance, 21:30 in Rome until its officers change it (war **Settings** → **Attack ends**, with "Use this time for the next wars too"). It is kept in `app_meta` as `alliance.<id>.war_end_early_minutes`, the minutes before matchmaking time, so it follows daylight saving.
- **Set time left** takes the time left as the game shows it (days, hours and minutes picked from lists, like the game's "1d 6:38") and overrides the usual end of that war; **Attack ends** in the war's **Settings** does the same with a day and a time, and says how long is left.
- The attack starts an hour after matchmaking (23:00 in Rome) with no button to press: it is worked out from `matchmaking_at`, so it follows daylight saving and needs neither the opposing alliance nor a scheduled job. A stored `attack_started_at` (a war opened by hand) wins over it.
- A war opened by hand counts as started.
- Once the end has passed, officers are asked for the result on the war plan, also when the next war has already opened.

## Who changes what

The dates belong to the hub admin. Officers of any alliance and the hub admin change the globals and bans in **Game settings**, reached from the dashboard and from the alliance menu.
