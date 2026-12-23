# Design

The UI is designed in **Claude Design** before it is built. This folder keeps a copy of that work under version control.

- Live canvas (owner only): <https://claude.ai/artifact/PA4MiMDUcxbXVy1F36U6CF>
- Snapshot in this repo: [`canvas/`](canvas/) – one `*.dc.html` file per artboard plus `canvas.json` (pages, layout, notes)
- Generators: [`tools/`](tools/) – the Python scripts that produced the artboards
- Design system (owner only): <https://claude.ai/artifact/EmSL9k8ViCTZeoeCtHvzoN>, snapshot in [`system/`](system/) – brand book ([`system/README.md`](system/README.md)), `tokens.json` for six themes, 19 components with guidelines and previews

The live canvas is the source of truth. When it changes, copy the files again into `canvas/` in the same pull request as the related work.

## Themes

The app ships three selectable themes. Each one has a dark and a light variant.

| Theme                | Status     | Character                                                      |
| -------------------- | ---------- | -------------------------------------------------------------- |
| **Cosmic Arena** (B) | Default    | Deep indigo surfaces, violet accent, display font for headings |
| Command Center (A)   | Selectable | Near-black surfaces, amber accent, dense "ops" feel            |
| Clean Ops (C)        | Selectable | Light surfaces, blue accent, neutral and calm                  |

All new screens are designed in Cosmic Arena first. The other themes reuse the same components with different tokens.

## Breakpoints and navigation

| Size    | Artboard width | Navigation                                                                                         |
| ------- | -------------- | -------------------------------------------------------------------------------------------------- |
| Phone   | 390 px         | Bottom bar: War, Defense, Roster, Counters, More (Alliance and Database live under More)           |
| Tablet  | 834 px         | 96 px icon rail with all sections                                                                  |
| Desktop | 1440 px        | 252 px sidebar grouped as War, Alliance, Database; top bar with season, champion search and avatar |

## Screen inventory

Canvas page **Directions** – the three theme directions (phone):

- `Main` (Command Center roster), `A-Warmap`, `B-Roster`, `B-Warmap`, `C-Roster`, `C-Warmap`

Canvas page **Cosmic Arena · Screens**:

| Screen            | Phone                           | Tablet               | Desktop               |
| ----------------- | ------------------------------- | -------------------- | --------------------- |
| Roster            | `B-Roster` (Directions)         | `S-Roster-Tablet`    | `S-Roster-Desktop`    |
| War plan          | `B-Warmap` (Directions)         | `S-War-Tablet`       | `S-War-Desktop`       |
| Members & invites | `S-Members-Phone`               | `S-Members-Tablet`   | `S-Members-Desktop`   |
| Alliance stats    | `S-Stats-Phone`                 | `S-Stats-Tablet`     | `S-Stats-Desktop`     |
| Champions         | `S-Champions-Phone`             | `S-Champions-Tablet` | `S-Champions-Desktop` |
| Champion detail   | `S-Champion-Phone`              | `S-Champion-Tablet`  | `S-Champion-Desktop`  |
| Relics            | `S-Relics-Phone`                | `S-Relics-Tablet`    | `S-Relics-Desktop`    |
| Light variant     | `S-Light-Roster`, `S-Light-War` | –                    | –                     |

Key decisions captured in the designs:

- War plan shows the **bans for the whole war**, shared by all three battlegroups.
- The war selector shows the war number ("War 1") with an **Off season / Season** badge; there is no "Prep" label.
- Roster filters sit on separate rows: rarity and rank, ascension (A1–A4), then classes.

Names, counts, owners and counters are sample data. Text in `[brackets]` is a placeholder for the game data pipeline (M3).

## Not designed yet

- Defense, Counters and Fight videos (War section)
- Sign-in and account screens
- Light variants beyond Roster and War plan

## Regenerating artboards

```sh
cd docs/design/tools
python3 gen2.py S-Members-Tablet   # writes ../canvas/S-Members-Tablet.dc.html
```

`canvas.json` is edited on the canvas (positions, notes); `canvas2.py` is the one-off script that added the Cosmic Arena page and is kept for reference.

Set `DESIGN_CANVAS_DIR` to write somewhere else. The roster artboards in `canvas/` contain edits made directly on the canvas that `gen.py` does not reproduce, so do not regenerate them from scratch.

## Logo and loaders

`@mcoc/ui` ships five logo proposals (`hub`, `shield`, `node`, `energy`, `mah`), drawn in SVG with theme tokens only so they follow the active theme. All of them stay in the library; `apps/web/src/lib/brand.ts` picks the one the app uses. Each has its own loader animation (nodes pulse, light scan, ring draws, glitch, turning rings), disabled when the user prefers reduced motion. Also provided: `Loader` (page or full screen, still caption with animated dots), `Spinner` (inline, also `Button loading`) and `Skeleton`. See Storybook, "Brand and loaders".
