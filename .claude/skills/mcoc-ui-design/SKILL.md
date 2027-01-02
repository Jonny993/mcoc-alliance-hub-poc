---
name: mcoc-ui-design
description: Use before building or changing any screen, component or style in MCOC Alliance Hub. Keeps every section visually uniform with the existing design system; it is not a restyle guide.
---

# MCOC UI design

The look of this app is already decided: the design system in `docs/design/system/README.md` (tokens, six themes, component guidelines) and the components in `packages/ui` ([`docs/development/ui.md`](../../../docs/development/ui.md)). Your job is to **extend it consistently**, not to invent a new direction. Do not pick new fonts, palettes, radii or layouts, and do not add decoration.

Read [`AGENTS.md`](../../../AGENTS.md) (UI components section) first. This skill adds the design judgement on top.

## Before you write UI

1. Find the screen that already looks like what you need and read how it is built. If the maintainer says "like section X", reuse X's component, never a lookalike.
2. Find the component in `packages/ui`. If it almost fits, extend it so it serves every case. New things start in the library, with story, test and docs entry.
3. A new visible element, even a small one (a switch, a row), gets a mockup shown to the maintainer before it is built.

## Rules that keep sections uniform

- **Tokens only.** Colours come from theme tokens (`text-fg`, `bg-surface`, `text-accent-ink`, ...), never hex or Tailwind palette colours. Radius is `rounded-card` for cards and `rounded-md` for controls. No shadows: depth is `bg` → `surface` → `surface-2` plus a 1px `line` border.
- **Type scale only.** Use the named sizes from `packages/ui/src/styles/tokens.css` (`text-page-title`, `text-section-label`, `text-body`, `text-control`, `text-small`, `text-caption`, `text-overline`, `text-stat`). Never hand-write `text-[13px]`; the token exists. Headings use the `heading` class (theme heading face). One `PageTitle` per screen.
- **One accent.** `accent` marks the single most important thing on screen (primary action, selected state, active nav). Problems are red through the danger tokens, never a white or undefined border.
- **Spacing** on the 4px grid, phone gutter 16, tablet 24, desktop 32. Pages use the shared `page-container`. Padding is even; nothing touches a border.
- **Actions.** Add, edit and remove are `ActionButton` (icon only on phone). Dialog and panel footers use the shared footer components so the save buttons stay in sight. Actions are real buttons, not underlined links. Deletes ask to confirm; closing with unsaved data asks to confirm.
- **Buttons look like buttons.** A button with a text label is bordered (`secondary`, or `primary` for the main action). `ghost` is only for icon-only buttons (close, help, menu). Never a bare accent-coloured word for an action; underlined text is for links inside a sentence only. Order in footers and panels: the confirming button on the left, then Reset, Clear or Cancel.
- **Forms and dialogs.** Edit dialogs never open the keyboard or a select by themselves. Only champion searches with an empty slot, and "add" forms, take focus. Never the browser's validation bubble: `DialogForm` turns it off, so an empty required field turns red and the footer names the field ("Fill in “Name”."). Here the precise wording helps; elsewhere errors stay soft. Any new form in a dialog uses `DialogForm` and `required`, nothing of its own.
- **Loading.** The one shared section loader; a spinner wherever a call happens. Nothing may appear late and shift the layout.
- **No spinner on the bottom menu.** The tapped menu icon blinks until the page is ready (`nav-blink`); a spinner is fine in other sections. The full-page section loader is not touched.
- **Cut text keeps its top.** `truncate` and `line-clamp-*` get a little vertical room from the global rule in `theme.css`, so accents, rings and brackets ("[ZA]", "Å") are not cut. Do not add `overflow-hidden` with a tight line height to a name by hand; use `truncate`. Test names with accents and symbols.
- **Copy.** English, sentence case, short, in the game's words. Error messages are soft and general ("The page could not be found. Go back to the Home."), never technical and never a list of instructions. No emoji, no exclamation marks.

## Mobile first, checked for real

Phone is the main use, one-handed, in a hurry. No wrapping on phone: shorten the label, use an icon, drop the count, or show portraits only. Long names must be cut (`CutText`) without breaking alignment.

Before handing over any UI change:

1. Render the real screen at 390, 834 and 1440 px with long names and realistic data (recipe for signed-in screenshots: project notes, `LOCAL_OPEN_ACCESS=true`).
2. Look at the screenshots yourself as a designer would: alignment, wrapped text, uneven padding, touching borders, late-appearing elements, contrast in a light and a dark theme.
3. Fix what you see, then attach the screenshots to the pull request.

## Self-critique (borrowed from generic frontend-design practice)

- Remove one thing that does not carry information: a border, a label, an icon, a colour.
- If two neighbouring sections do the same job, they must look and behave the same.
- Do not spend boldness anywhere. Consistency is the goal here.
