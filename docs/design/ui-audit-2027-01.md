# UI consistency audit, January 2027

Scope: `apps/web` and `packages/ui` on `develop` (e803736). Method: searches of the source for values that bypass the design system. Screens were then checked in a browser (see the last sections).

## Already consistent

- No hex or Tailwind palette colours in screens (only the sign-in provider logos and the PWA theme colour).
- Radius goes through `rounded-card` (94 uses) and `rounded-md`; no shadows.
- Dialogs, panels, actions and the loader come from `packages/ui` or `features/shared`.

## Found

| Finding                                                                                                                                                                                                   | Where                                                                                             | Proposed fix                                                                                                                                            |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Hand-written sizes instead of the type tokens: `text-[13px]` ×23 (= `text-small`), `text-[15px]` ×8 (= `text-body`), `text-[14px]` ×6 (= `text-control`), `text-[12px]`, `text-[11px]` ×12, `text-[10px]` | app shell, activity, invite, Button `sm`                                                          | Replace with the named tokens                                                                                                                           |
| Screen and card headings have no token: `text-[24px]` ×7 (sign-in, welcome, invite, in-app gate) and `text-[17px]` ×6 (members, season, dashboard, sign-in methods, deleted alliances)                    | auth pages, members, season, dashboard                                                            | Add two tokens to the type scale (auth title, card heading) and one shared heading component; needs the maintainer's approval as a design-system change |
| `text-[20px]`, `text-[22px]`, `text-[26px]`, `text-[18px]` one-offs                                                                                                                                       | various                                                                                           | Map to the nearest token or `text-stat`                                                                                                                 |
| 13 raw `<button>` elements in features                                                                                                                                                                    | war board, quick fill, roster board, players panel, account menu, player switcher, activity table | Check each: keep when it is a cell or node, move to `Button`/`ActionButton` when it is an action                                                        |
| Two stacked pull requests touch the UI (#321 menu spinner, #323 fight videos)                                                                                                                             | -                                                                                                 | Not changed here; re-audit after they merge                                                                                                             |

## Done in the follow-up pull request (issue 326)

- Three tokens added to the type scale: `title` (24px), `card-heading` (17px), `tag` (11px). They keep the sizes already on screen, so no layout shifts.
- About 65 hand-written sizes replaced by tokens (`small`, `body`, `control`, `caption`, `title`, `card-heading`, `tag`) in 36 files. Small text that had no weight now takes the token's weight (500), as the other small text already does.
- Screens checked at 390, 834 and 1440 px in the Cosmic Arena dark theme, signed in as hub admin with mock data: roster, war plan, members, season, activities, settings, dashboard, login, defense, champions. No horizontal overflow, no wrapped titles.

## Proposals (they would change how a screen looks)

1. **Heading sizes.** Headings still use seven sizes: 15, 17, 18, 20, 22, 24 and 26px (dialog 22, sheet 20, dashboard 20 and 26, war panels 18, cards 15 or 17). Proposal: one scale of three, `title` 24, `card-heading` 17, `heading-sm` 15, used by dialogs, sheets and pages.
2. **Page title position.** The title sits at a different height per section (Settings and Activities at the top, Roster lower, because it is centred against the member select and the Preview button). Proposal: top-align the title row everywhere, or move member select and Preview below the title.
3. **Hand-made chips and links.** The rank chips in the defense players panel and the class icon buttons in the war board are lookalikes of `Chip`. "Or add one by hand" in the roster and the "show more" pill in the players panel are underlined text or hand-made pills, where the rules ask for real buttons. Proposal: extend `Chip` (compact size, icon-only) and use `Button` variant ghost.
4. The other raw `<button>` elements are rows, nodes and cards that act as one big target, which is correct.
5. Fight videos (#323) and the bottom menu spinner (#321) are not yet on `develop`: audit them after they merge.
