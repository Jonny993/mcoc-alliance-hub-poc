# UI package (`@mcoc/ui`)

`packages/ui` is the design system in code ([ADR 0007](../adr/0007-design-system-shadcn-storybook.md)). It follows the design system in [`docs/design/system/`](../design/system/README.md): same tokens, same six themes, same components.

## Using it in an app

Import the stylesheet once, in the app's global CSS, instead of Tailwind itself:

```css
@import "@mcoc/ui/styles.css";
```

It brings Tailwind CSS 4, `tw-animate-css`, the self-hosted fonts (Fontsource: Inter, Oxanium, Space Grotesk, Inter Tight), the tokens and the theme mapping, and tells Tailwind to scan the package sources.

Components are imported one by one:

```tsx
import { Button } from "@mcoc/ui/button";
```

Next.js must transpile the package (`transpilePackages: ["@mcoc/ui"]`).

## Themes

Six themes, set with `data-theme` on `<html>`: `cosmic-dark` (default, also applied when the attribute is missing), `cosmic-light`, `command-dark`, `command-light`, `clean-light`, `clean-dark`. The list and a type guard live in `@mcoc/ui/themes`.

Each theme changes the colour tokens and, through `src/styles/theme.css`, the heading face, heading case and tracking (`--heading-*`) and the card radius (`--card-radius`). Components never check the theme name.

## Game components

| Entry              | Components                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `champion-card`    | `ChampionCard`, `championClassLabels`, `classColor`, `championInitials`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `champion-details` | `ChampionDetails` (fixed header and jump chips, scrolling sections, footer; empty sections and their chips are left out), `DetailsPills`, `DetailsNote`, `DetailsSubheading`, `DetailsStats` (icon, segmented bar and coloured rank badge per stat, as on mcoc.gg), `DetailsFocus`, `DetailsRotation` (steps with moves as chips), `DetailsHits`, `DetailsTiles` (abilities, immunities and reactions with icon; a tile opens to its glossary, the kit text it comes from or its synergy), `DetailsKitBlocks`, `DetailsToggle`, `DetailsRelics` (a row of relics: round backdrop with the art and the icons to take, coloured by stat for Statcast and by class for Battlecast; an icon opens what it does), `DetailsSynergies` (closed rows with the partners' portraits, open to the effect) |
| `hint-popover`     | `HintPopover`: a card on hover or focus that a click or tap keeps open (phones have no hover). The base of `ChampionHint` and of the relic icons; use it for any "tap to see more" hint                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `champion-badges`  | `ClassBadge`, `StarBadge`, `RankBadge`, `AscensionBadge`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `class-icon`       | `ClassIcon`, `ClassIconProvider` (original icon URLs from the wiki, like portraits), `classIcons` fallback symbols                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `ban-chip`         | `BanChip`: a banned champion, shown once for the whole war                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `map-node`         | `MapNode` (`default`, `mine`, `boss`, `fight`): 40px tap target, label with number and defender                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `war-map`          | `WarMap` (50-node classic layout, content through `renderNode`) and `WarMapSlot`: shared by war defense and attack                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `champion-avatar`  | `ChampionAvatar`: round portrait with class ring, red when duplicate; `GlobalAvatar` adds the global's icon                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `class-bar`        | `ClassBar` and `championClassOrder` (Cosmic, Tech, Mutant, Skill, Science, Mystic)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `champion-row`     | `ChampionRow`: a champion to tap in a list (portrait, name, note, details)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `champion-search`  | `ChampionSearch`: search field with `ChampionRow` results, arrow keys and Enter; the caller filters (with `searchByName`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `champion-picker`  | `ChampionPicker`: search by name plus class chips, filtering done locally on the list it is given                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |

## Tokens

- Source of truth: `src/tokens/tokens.json`, a copy of `docs/design/system/tokens.json`. When the design system changes, copy the file again.
- `pnpm --filter @mcoc/ui tokens` regenerates `src/styles/tokens.css`. A unit test fails when the CSS is out of date. The generated file is excluded from Prettier.

Tailwind utilities available from the tokens:

| Kind     | Utilities                                                                                                                                                                                                                                                                     |
| -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Surfaces | `bg-bg`, `bg-surface`, `bg-surface-2`, `border-line`                                                                                                                                                                                                                          |
| Text     | `text-fg`, `text-fg-muted`, `text-accent-ink`, `text-danger`, `text-on-accent`                                                                                                                                                                                                |
| Accent   | `bg-accent`, `bg-accent-soft`, `border-accent-ink`                                                                                                                                                                                                                            |
| Classes  | `text-class-cosmic` … `bg-class-mystic` (Cosmic, Tech, Mutant, Skill, Science, Mystic)                                                                                                                                                                                        |
| Type     | `text-page-title`, `text-stat`, `text-initials`, `text-section-label`, `text-body`, `text-body-strong`, `text-control`, `text-small`, `text-caption`, `text-overline`, `text-micro`; `font-sans`, `font-heading`; `heading` (heading face with the theme's case and tracking) |
| Shape    | `rounded-sm` 6px, `rounded-md` 10px, `rounded-lg` 14px, `rounded-pill`, `rounded-card` (per theme)                                                                                                                                                                            |
| Sizes    | spacing on a 4px grid (`p-4` = 16px); `h-touch-target`, `h-nav-bottom`, `w-nav-rail`, `w-nav-sidebar`                                                                                                                                                                         |

## Components

Components follow shadcn/ui conventions (`components.json`): source owned by the project in `src/components/`, Radix primitives from `radix-ui`, variants with `class-variance-authority`, class merging with `cn()` from `@mcoc/ui/lib/cn`, icons from `lucide-react`. Each component has:

- `<name>.tsx` with a `data-slot` attribute and a short doc comment
- `<name>.test.tsx` (Vitest + Testing Library, jsdom)
- `<name>.stories.tsx` covering its variants and states
- an entry in `package.json` `exports`

### Base components

Import each from its own entry, for example `@mcoc/ui/select`.

| Entry                  | Components                                                                                           |
| ---------------------- | ---------------------------------------------------------------------------------------------------- |
| `badge`                | `Badge`, `SeasonBadge`                                                                               |
| `chip`                 | `Chip`, `ChipDot`, `ChipCount`, `ChipPending` (the chip lights up and pulses while its filter loads) |
| `icon`                 | `Icon` (17 design system names mapped to lucide-react), `iconNames`                                  |
| `input`                | `Input`, `NativeSelect`, `Textarea` (one field look, `sm` for dense tables), `SearchField`           |
| `select`               | `Select`, `SelectTrigger`, `SelectValue`, `SelectContent`, `SelectItem` (Radix, keyboard friendly)   |
| `tabs`                 | `Tabs`, `TabsList`, `TabsTrigger`, `TabsContent`, `SegmentedControl` (accent-filled tab list)        |
| `nav-tabs`             | `NavTabs`: tabs that are links to sibling pages (pass the router link with `renderLink`)             |
| `form-dialog`          | `FormDialog`: dialog with a form that asks before discarding what was typed                          |
| `global-mark`          | `GlobalMark`: the war global icon, with a globe fallback                                             |
| `accordion`            | `Accordion`, `AccordionItem`, `AccordionTrigger`, `AccordionContent`: collapsible cards (Radix)      |
| `card`                 | `Card` (optional section title)                                                                      |
| `stat-tile`            | `StatTile`                                                                                           |
| `progress-bar`         | `ProgressBar` (`role="progressbar"`, optional class colour)                                          |
| `list-row`             | `ListRow`                                                                                            |
| `avatar`, `page-title` | `Avatar`, `PageTitle`                                                                                |

## Storybook

```sh
pnpm storybook          # http://localhost:6006
pnpm build-storybook    # static build in packages/ui/storybook-static
```

The phone viewport (390px) is the default; tablet (834px) and desktop (1440px) are in the viewport menu. The theme menu switches between the six themes, and a theme can be set from the URL, for example `&globals=theme:Clean Ops Light`. The accessibility addon checks every story.

## Overlays and data display

| Entry            | Components                                                                                                                                                                                                                                          |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `dialog`         | `Dialog`, `DialogHeader`, `DialogBody`, `DialogFooter`, `DialogForm` (only the body scrolls; full screen on phone, centred panel from tablet; on touch screens only a field marked `data-autofocus` is focused on opening; fits above the keyboard) |
| `sheet`          | `Sheet`: bottom sheet on phone and right panel from tablet; `side="left"` or `"right"` for a fixed edge                                                                                                                                             |
| `action-bar`     | `ActionBar`: the buttons of a panel or dialog, fixed at the bottom clear of the home indicator, with the error above them (`PanelFooter` is the same; `DialogFooter` uses it)                                                                       |
| `panel`          | `Panel`, `PanelHeader`, `PanelBody`, `PanelFooter`: working side panel (node panels, quick fill)                                                                                                                                                    |
| `confirm-dialog` | `ConfirmDialog`: asks before a step; `tone="primary"` when nothing is lost                                                                                                                                                                          |
| `notice`         | `Notice`: a boxed sentence about the page (read-only, missing, still to do); `tone="danger"` for a problem                                                                                                                                          |
| `toast`          | `Toaster` (mount once) and `toast()` from sonner, styled with the tokens                                                                                                                                                                            |
| `step-guide`     | `StepGuide`: illustrated instructions, all steps at once (`list`) or one per page with Back and Next (`pages`); `GuideImage`, a picture that takes no room when it cannot load                                                                      |
| `table`          | `Table`, `TableHeader`, `TableBody`, `TableRow`, `TableHead`, `TableCell`, `TableCaption`                                                                                                                                                           |
| `tooltip`        | `TooltipProvider`, `Tooltip`, `TooltipTrigger`, `TooltipContent`: never the only place for information                                                                                                                                              |
| `dropdown-menu`  | `DropdownMenu` with items, checkbox items, labels and separators                                                                                                                                                                                    |

### Working panels

Every panel where the user edits something (defense node, war node, quick fill, player team) is a `Panel`. Do not rebuild one from `Sheet`:

- `Panel` follows the visible part of the screen (notch, on-screen keyboard) and freezes the page behind it. It is open while mounted. The page is frozen before the content renders, and on touch screens the panel fades in where it stays: a field that takes the focus while the page or the panel is moving makes the iPhone view jump. For the same reason the page is released only once the keyboard has closed. Fields inside a panel are focused by `focusField`, because iOS otherwise scrolls the view to centre them; use `autoFocus` of `ChampionSearch`, not the HTML attribute.
- Changes are a draft until the save button in the footer; the panel then closes and the page shows its loader. No saving on every tap.
- `PanelBody` is the only part that scrolls. `PanelFooter` holds the actions and stays in sight.
- Match champion names only with `searchByName` / `matchesName` from `@mcoc/ui/lib/champion-match`: it ignores case, accents, punctuation and spaces ("modok" finds M.O.D.O.K., "spiderwoman" finds Spider-Woman), matches inside words and puts names that start with the text first. Never write another name filter.
- Pick champions with `ChampionSearch`. Set `autoFocus` only when typing is the obvious next step (an empty node); without it the panel itself takes the focus and a phone keeps its keyboard closed.
- Ask with `ConfirmDialog` before discarding or deleting.
