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

## Also done in the same pull request (approved by the maintainer)

1. **Heading scale.** Headings now use three tokens: `title` 24 (was 26 on the dashboard), `section-title` 20 (dialog title was 22, sheet and alliance names 20) and `card-heading` 17 (was 17 and 18). Smaller headings use `body`. Left as they are on purpose: the toast (14), the search input (16, stops iOS zoom), the page title on tablet and up (32), two badge labels (10, 11).
2. **Page title position.** On tablet and desktop the Roster title is top-aligned with the member select, like the other sections.
3. **Lookalike chips.** `Chip` has a `size`: `md`, `sm` (card headers, used by the rank chips of the players panel) and `icon` (class buttons of the war board). The selected rank is now the common selected chip (soft accent) instead of a filled one.
4. **Link-buttons.** "Or add one by hand", "How do I take the screenshots?" (roster) and "Show more" (players panel) are `Button`s.

## Fight videos section (after PRs 321 and 323 merged)

Checked list, champion page and the add dialog at phone width and the champion page on desktop. Hand-written sizes (20, 15, 13, 12, 11px) moved to tokens and the drop shadow on the portrait tiles removed (the design has no shadows). Not changed, for the maintainer to judge: the card title keeps room for two lines, which leaves a gap above "Notes" when the title has one; the small "open on YouTube" badge sits over the corner of the counter portrait; the play button uses a white disc over the picture, like a media player.

## Still open

- Themed 404 and error pages (there are none: a wrong address shows the white default page), validation bubbles in the alliance forms and the button order rule, in a follow-up pull request.
