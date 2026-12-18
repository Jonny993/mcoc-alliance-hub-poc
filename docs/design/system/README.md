# MCOC Alliance Hub

The design system of MCOC Alliance Hub, a free, non-commercial companion app for Marvel Contest of Champions alliances: rosters, war planning, counters and the champion database. It is built mobile-first and used mostly on a phone during alliance war, often one-handed and in a hurry.

Source designs: the Claude Design canvas _MCOC Alliance Hub – visual directions_ (pages _Directions_ and _Cosmic Arena · Screens_), copied in the repository under `docs/design/canvas/`.

## Themes

Three themes, each in a dark and a light variant, chosen by the player in settings. **Cosmic Arena · Dark is the default.** Set the theme with `data-theme` on `<html>`:

| `data-theme`            | Theme          | Heading face       | Card radius      |
| ----------------------- | -------------- | ------------------ | ---------------- |
| `cosmic-dark` (default) | Cosmic Arena   | Oxanium, uppercase | `radius-lg` 14px |
| `cosmic-light`          | Cosmic Arena   | Oxanium, uppercase | 14px             |
| `command-dark`          | Command Center | Space Grotesk      | `radius-md` 10px |
| `command-light`         | Command Center | Space Grotesk      | 10px             |
| `clean-light`           | Clean Ops      | Inter Tight        | 12px             |
| `clean-dark`            | Clean Ops      | Inter Tight        | 12px             |

Colour tokens change per theme. The heading face, its case and tracking, and the card radius change through three CSS variables in `components/bundle.css`: `--font-heading`, `--heading-case`, `--radius-card`. Components read those, never a theme name.

## Content fundamentals

- **English only** in the product, short and literal. Use the game's own words: battlegroup (BG1–BG3), node, path, defender, attacker, ban, rank (R1–R5), ascension (A1–A4), signature level (Sig 200), rarity (7★).
- Sentence case for buttons and labels ("Edit roster", "Search member"); page titles are short nouns ("War plan", "Members & invites"). Cosmic Arena renders titles and card headings in uppercase through CSS: write them in sentence case.
- Numbers carry the meaning: "20 / 30", "Path 7/5 · 4 fights", "BG1 10/10". Use a thin middle dot `·` to join facts on one line.
- No exclamation marks, no emoji, no game-art pastiche. Placeholders for data still to come are written in `[brackets]`.

## Visual foundations

- **Surfaces stack in three steps**: `bg` (page) → `surface` (cards, navigation) → `surface-2` (controls on a card). Borders are 1px `line`. No shadows: depth comes from the surface steps.
- **One signal colour per theme**: `accent`. It marks the single most important thing on screen: the primary button, the selected segment, the nodes assigned to me, the active nav item. Selected chips and active nav use the quieter `accent-soft` fill with `accent-ink` text. Never use the accent for decoration.
- **Class colours** (`class-cosmic` … `class-mystic`) identify a champion's class everywhere: card initials and stripe, filter dots, distribution bars. They are bright in dark themes and deepened in light themes so they stay legible. Classes always appear in the order Cosmic, Tech, Mutant, Skill, Science, Mystic.
- **Type**: the heading face for screen titles, card headings, big numbers and champion initials; Inter for everything else. Scale in `tokens.json` (`page-title` 28px on phone, 32px on tablet and desktop).
- **Spacing** on a 4px grid (`space-1` … `space-10`). Phone gutter `space-4`, tablet `space-6`, desktop `space-8`. Controls are 40px tall (`space-10`), tap targets at least 44px (`touch-target`).
- **Contrast**: `text`, `text-muted` and `accent-ink` reach 4.5:1 on `bg`, `surface` and `surface-2` in all six themes; class colours reach 3:1 on `surface`. Focus is a 2px `accent-ink` outline with a 2px gap.

## Layout and navigation

| Breakpoint | Width      | Navigation (`AppNav`)                                                                             | Layout                                                  |
| ---------- | ---------- | ------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| Phone      | < 768px    | `bottom`: War, Defense, Roster, Counters, More                                                    | one column; filters as horizontally scrolling chip rows |
| Tablet     | 768–1199px | `rail`: 96px icon rail, all nine sections                                                         | one wide column, 4-up champion grid                     |
| Desktop    | ≥ 1200px   | `sidebar`: 252px, grouped War / Alliance / Database; top bar with season, champion search, avatar | two or three columns: list + detail, map + players      |

Sections: War (War plan, Defense, Counters, Fight videos), Alliance (Roster, Members & invites, Stats), Database (Champions, Relics).

## Iconography

Stroke icons on a 24px grid, 1.8px stroke, round caps and joins, drawn with `currentColor` (`Icon` component). Every section has its own icon (`map`, `shield`, `target`, `video`, `roster`, `users`, `chart`, `star`, `gem`). There is no logo yet: the brand is set in type, "ALLIANCE HUB" in the heading face.

Champion portraits and game art are not part of this system. Champions are shown by their initials in their class colour.

## Using this system

- Tokens: `tokens.css` (generated from `tokens.json`); set `data-theme` on `<html>`.
- Components: `components/bundle.js` defines `window.MCOC` (React 18), styles in `components/bundle.css`, props in `components/index.d.ts`, guidelines in `components/<Component>/README.md`.
- In the app repository these become `packages/ui` (React 19, Tailwind 4 theme variables from the same tokens).
