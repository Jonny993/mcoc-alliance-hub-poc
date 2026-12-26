# Prestige

Prestige (the game's "hero rating") of a champion depends on its rarity, rank, signature level and ascension. The player's prestige is the average of the 30 highest champion values.

## Calculation

`@mcoc/game-data/prestige` holds a pure function, `calculatePrestige(shared, champion, { rarity, rank, signature, ascension })`:

1. Maximum health and attack of the rarity and rank become ratings (health × 0.074, attack × 1), rounded up.
2. Each rating modifier raises them (rounding up at every step), then the rank multipliers.
3. If the signature level is above 0, each signature modifier raises them again, following a curve (`a·sig^exp + b·sig + c`) or a logarithmic growth constant.
4. Ascension tiers add a bonus when they count towards prestige.
5. Above 10,000 the result keeps four significant digits.

Rarity keys follow the stars: `un` 2★, `rar` 3★, `ep` 4★, `leg` 5★, `t6` 6★, `t7` 7★ (`rarityFromStars`). 1★ champions have no prestige.

## Data

- `prestige_shared`: one row with the modifiers, curves and rarity properties used by every champion.
- `champion_prestige`: one row per champion with its per-rank inputs, the source id and the entity tag of the last download.

Prestige itself is never stored: it is computed from these inputs, so a roster entry always shows the value for its own rank, signature and ascension. The tables are filled only by the import and the data never goes into the repository.

## Weekly import

`pnpm --filter @mcoc/game-data import:prestige [--dry-run]` runs as a step of the weekly refresh, after the champion import. It downloads one file per champion, one at a time with a pause between requests, and skips files whose entity tag did not change. Champions are paired with the catalog by name (`PRESTIGE_ALIASES` lists the exceptions). What the server serves is also kept as a saved copy (see Saved copies of the source in [game data](game-data.md)), used when the server is down. It never deletes rows and writes nothing when the shared data is too small, too few champions match, or too many champions fail the sanity checks (prestige must grow with rank and signature).

The source's terms of use limit automated copying. The maintainer accepted that for this personal proof of concept; nothing downloaded is committed or redistributed.

## Tests

Unit tests use small made-up numbers that can be checked by hand, not game data. To check against the real data, run the import with `--dry-run` and compare a few champions with the game.

## In the app

- **Roster** (`/<alliance>/roster`): each card shows its prestige as "PI 40,600" at the end of the second line, the list opens sorted by prestige, highest first, and equal values go alphabetical; the "Prestige" sort chip flips it to lowest first (entries without data count as the lowest), and a `SummaryBar` ("Prestige · top 30 · NO RELICS": the numbers leave relics out) shows the player's prestige (a floating box at the bottom right, above the menu on a phone) (`playerPrestige`: average of the 30 highest champions, a champion counted once with its best version) and the number of entries. The bar always covers the whole roster, not the filtered cards. Numbers are formatted with thousands separators (`40,600`).
- Prestige is computed on the server for the roster entries of the member being viewed (`features/roster/prestige-data.ts`). When the tables are empty or missing the page shows no prestige and works as before.
- The champions catalog opens sorted by the best prestige a champion can reach (highest rarity and rank, signature 200, all ascensions), with "Highest rarity" as the only other order. That number is stored in `champion_prestige.max_prestige` by the import; rows without it are downloaded again once to fill it in.
- The champion details have a prestige block with rarity, rank, ascension and a signature slider (`DetailsPrestige`; `prestigeTableFor` calculates every combination on the server).
- Ranked relics raise a player's prestige in the game further; they are not counted and will not be, which is why the bar says "NO RELICS".
