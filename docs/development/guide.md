# Guide and tutorials

## Guide

`/guide` is one list of topics, the same for everybody, and **what each role sees differs**: a member sees how to use the app; an officer also sees the officers' steps inside the topics (placing defenders, running a war, quick fill) and the topics Members and invites, War season and Game settings; the hub admin also sees Alliance settings and the admin-only steps. It is for people accepted in at least one alliance: everybody else is sent to the waiting page. On a phone it is under **More**.

Every screen has a **?** beside its title that opens the guide at its topic (`guideHref(topic)`). The topic ids are stable because the tours link to them: `start`, `roster`, `notifications`, `defense`, `war`, `members`, `season`, `game-settings`, `alliance-settings`, `activity` (hub admin), `champions`, `relics`, `settings`.

The roster topic holds both ways to add champions, the Battlegrounds Deck screenshots tutorial in the middle and adding by hand after it. The `war` topic holds the quick fill guide for officers. They are the same steps, pictures included, as where they open by themselves. The [notifications](notifications.md) topic explains how to turn push on.

A topic or a step has a `from` role (`officer` or `admin`); leave it out for everybody. `guideFor(role)` in `content.ts` gives the topics a role sees.

All the copy is in `apps/web/src/features/guide/content.ts`, apart from the components, so that a second language only needs a second file ([#164](https://github.com/Jonny993/mcoc-alliance-hub-poc/issues/164)). Update it when a screen it describes changes.

## Quick fill guide

The war quick fill (officers only) opens with a five-step guide the first time. **Ok, I know how** on the last step saves `quick-fill-guide` in `user_flags` (a cookie in local open mode), and the **?** button next to the node count opens it again. Six steps show a crop of the war map with the walking order (the arrows on the first four are drawn by the app over the picture); the list in step 2 is the fallback when a picture is missing. The copy is `quickFillSteps` in `content.ts`; change it when the order or the screen changes.

## Battlegrounds Deck tutorial

The screenshot import shows it first. **Ok, I know how** on the last step saves `battle-deck-tutorial` in `user_flags`, one row per account, so it does not come back on any device; the **?** button of the import opens it again. In local open mode there is no account and a cookie is used instead.

A step is shown with its picture, or with an icon while it has none. A video or GIF can take the place of a picture (`StepGuide` media).

## Pictures

The pictures are screenshots of the game, so they are never committed. They live with the rest of the private art, and `/assets/tutorial/` only answers to people in an alliance:

| File in `.data/assets/optimized/tutorial/`                      | Step                                                                                            |
| --------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `game-fight.webp`                                               | Fight! on the home screen                                                                       |
| `game-battlegrounds.webp`                                       | The Battlegrounds card                                                                          |
| `game-battle-deck.webp`                                         | The Battlegrounds Deck tile                                                                     |
| `battle-deck-empty.webp`                                        | The bottom bar with 0 drafted                                                                   |
| `battle-deck-scroll.webp`                                       | Two screenshots that share one row                                                              |
| `quick-fill-1.webp` to `quick-fill-5.webp`, `quick-fill-7.webp` | War map crops of the quick fill guide: nodes 1-9, 18-10, 19-27, 36-28, the islands, the diamond |

Upload new or changed pictures to the Blob store (see [Game data](game-data.md)):

```sh
pnpm --filter @mcoc/game-data assets:upload --only=tutorial/game-fight.webp,tutorial/game-battlegrounds.webp,tutorial/game-battle-deck.webp,tutorial/battle-deck-empty.webp,tutorial/battle-deck-scroll.webp --force
```

The quick fill pictures (new files, so no `--force`: files already in the store are not sent again):

```sh
pnpm --filter @mcoc/game-data assets:upload --only=tutorial/quick-fill-1.webp,tutorial/quick-fill-2.webp,tutorial/quick-fill-3.webp,tutorial/quick-fill-4.webp,tutorial/quick-fill-5.webp,tutorial/quick-fill-7.webp
```

## Tours and help

- **Landing.** `/<tag>` and the dashboard open the war plan, except for an account that has not seen the welcome tour (flag `onboarding-tour`): it lands on the roster ([`landing.ts`](../../apps/web/src/features/guide/landing.ts)).
- **One tour per screen.** Roster, War, Defense, Members, Season, Champions, Relics, Settings, and (for the hub admin) Alliance settings and Game settings each have a tour ([`tours.ts`](../../apps/web/src/features/guide/tours.ts)) of two to ten steps that points at parts of the real screen with [Driver.js](https://driverjs.com) (MIT). The steps differ by role (members read and play, officers plan), and a step whose target is not on screen is skipped. A screen shows its tour with `<SectionTour tour="war" role={...} />`; it starts once per account (flag `tour-<id>`, the roster keeps `onboarding-tour`) and counts as seen as soon as it starts, so leaving halfway and coming back does not restart it.
- **Replay.** `/<tag>/<section>?tour=<number>` shows a tour again (`tourHref(slug, id)` builds it, with a new number each time so Back does not repeat it). The Guide has **Take the tour** for the roster one.
- **Install sheet.** It never opens over a tour: it waits for the tour to end.
- **Empty roster.** The roster shows an **Upload your roster** button that opens the screenshot import.
- **"?" on every screen.** `GuideHelp` puts a `HelpButton` beside the title. It links to `/guide?topic=<id>`, which opens that topic; the back arrow returns.
