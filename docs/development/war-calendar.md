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

The hub admin edits them in **Game settings**. A new period starts with a copy of the previous globals and bans.

An off season carries the number of the season it follows: Kabam's "Pre-Season 72" is **Off season after 71**.

## Where the dates come from

The workflow `calendar.yml` runs `pnpm --filter @mcoc/game-data import:calendar` twice a day (`--dry-run` prints without writing). It reads the "Alliance War Season N" posts of playcontestofchampions.com through its WordPress API.

- A date typed by the hub admin (`manual`) is never overwritten.
- While an announcement is missing, periods are filled 45 days ahead at the usual lengths (`estimated`).
- When the posts cannot be read the run fails and opens the issue **War calendar sync failed**.
- It runs for `develop`, and also for `production` when the repository variable `WEEKLY_REFRESH_PRODUCTION` is `true`.

## Opening

Nothing opens on a schedule. The first visit to the war, defense or season page after matchmaking starts does it (`apps/web/src/features/calendar/sync.ts`):

1. A period that began closes the alliance's season and opens the next one, with the defense copied.
2. If the alliance plays that kind of war (**War season → Wars we play**), the war of the current matchmaking time is added, with the tier of the previous one. Its number is its place in the period.
3. Each matchmaking time is used once: a deleted war does not come back.

A season typed ahead of the calendar is left alone and flagged on the season page.

## Attack times

`wars.attack_started_at` and `wars.attack_ends_at` are the only source; the [attack reminder](notifications.md) reads them.

- A war opened by the calendar is **not started** and ends at the latest 48 hours after matchmaking opened.
- **Attack started** sets the end 44 hours later, never past that limit.
- A war opened by hand counts as started.
- In the war's **Settings**, "Attack ends in" takes the time left as the game shows it.
- Once the end has passed, officers are asked for the result on the war plan, also when the next war has already opened.
