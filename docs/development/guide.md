# Guide and tutorials

## Guide

`/guide` shows the first steps in the app, in two tabs: **Member** and **Officer** (officers and the hub admin start on the second). It is for people accepted in at least one alliance: everybody else is sent to the waiting page. On a phone it is under **More**.

All the copy is in `apps/web/src/features/guide/content.ts`, apart from the components, so that a second language only needs a second file ([#164](https://github.com/Jonny993/mcoc-alliance-hub-poc/issues/164)). Update it when a screen it describes changes.

## Quick fill guide

The war quick fill (officers only) opens with a five-step guide the first time. **Ok, I know how** on the last step saves `quick-fill-guide` in `user_flags` (a cookie in local open mode), and the **?** button next to the node count opens it again. It has no game pictures: the order of the nodes is drawn from the app's own list, so nothing needs uploading. The copy is `quickFillSteps` in `content.ts`; change it when the order or the screen changes.

## Battle Deck tutorial

The screenshot import shows it first. **Ok, I know how** on the last step saves `battle-deck-tutorial` in `user_flags`, one row per account, so it does not come back on any device; the **?** button of the import opens it again. In local open mode there is no account and a cookie is used instead.

A step is shown with its picture, or with an icon while it has none. A video or GIF can take the place of a picture (`StepGuide` media).

## Pictures

The pictures are screenshots of the game, so they are never committed. They live with the rest of the private art, and `/assets/tutorial/` only answers to people in an alliance:

| File in `.data/assets/optimized/tutorial/` | Step                               |
| ------------------------------------------ | ---------------------------------- |
| `game-fight.webp`                          | Fight! on the home screen          |
| `game-battlegrounds.webp`                  | The Battlegrounds card             |
| `game-battle-deck.webp`                    | The Battle Deck tile               |
| `battle-deck-empty.webp`                   | The bottom bar with 0 drafted      |
| `battle-deck-scroll.webp`                  | Two screenshots that share one row |

Upload new or changed pictures to the Blob store (see [Game data](game-data.md)):

```sh
pnpm --filter @mcoc/game-data assets:upload --only=tutorial/game-fight.webp,tutorial/game-battlegrounds.webp,tutorial/game-battle-deck.webp,tutorial/battle-deck-empty.webp,tutorial/battle-deck-scroll.webp --force
```
