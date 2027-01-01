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
