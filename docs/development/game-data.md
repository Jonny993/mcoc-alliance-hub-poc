# Game data (`@mcoc/game-data`)

`packages/game-data` fills the catalog tables from community sources. The why is in [ADR 0011](../adr/0011-game-data-from-the-mcoc-wiki.md).

## Champions

Source: the [Marvel Contest of Champions Wiki](https://marvel-contestofchampions.fandom.com) (text under CC BY-SA), through its MediaWiki API.

1. `fetchChampionPages()` lists `Category:Champion` with the class, tier, unplayable and trophy categories and the page image, following the API's continuation.
2. `selectChampions()` keeps playable champions with exactly one class and reports the skipped pages with a reason (`unplayable`, `no-class`, `several-classes`, `trophy-recruit`).
3. `upsertChampions()` inserts or updates rows matched by `(source, source_id)`. Rows are never deleted.

```sh
pnpm --filter @mcoc/game-data import:champions --dry-run   # fetch and print, write nothing
pnpm --filter @mcoc/game-data import:champions             # write to DATABASE_URL (root .env)
```

After pulling changes, `pnpm db:refresh` from the repository root runs `pnpm install`, the migrations and this import in one go.

The import stops without writing when fewer than 300 champions come back, so a broken source cannot shrink the catalog.

CI runs it after the migrations on every push to `develop` and `main` (job _Database migrations and game data_), so each environment refreshes its catalog on deploy.

## Tags and abilities

The wiki groups its champion categories: subcategories of `Category:Champion Tags` and `Category:Origin` become `champions.tags` (alignment, size, playstyle, affiliations, origin), subcategories of `Category:Ability` become `champions.abilities` (abilities, immunities, resistances). Everything else (class, tiers, maintenance categories) is ignored. The champion dialog in the app splits them into Playstyle, Abilities, Immunities, Resistances and Tags.

## Portraits

Each champion row stores `image_url`, the portrait the wiki shows on the champion page (Kabam art). The app loads it from the wiki's image host and falls back to the initials.

A private copy can be kept on your machine, never in git:

```sh
pnpm --filter @mcoc/game-data portraits:backup           # downloads missing portraits to .data/portraits/
pnpm --filter @mcoc/game-data portraits:backup --force   # downloads them all again
```

For the original art, full size (champion portraits and the six class icons):

```sh
pnpm --filter @mcoc/game-data assets:backup           # downloads what is missing to .data/assets/
pnpm --filter @mcoc/game-data assets:backup --force   # downloads everything again
```

It writes `.data/assets/champions/<slug>.<ext>` and `.data/assets/classes/<class>.<ext>`, each folder with a `manifest.json`. Portraits come from the wiki, with mcoc.gg as a fallback when the wiki refuses a file; the class icons are the colour SVGs from mcoc.gg. The script lists every file it could not download.

`.data/` is git-ignored. Do not commit or upload these files.

## Tests

Unit tests use trimmed real API responses in `src/wiki/__fixtures__/`: continuation, categories split across batches, unplayable pages, trophy recruits and pages without a class.

## War nodes

`src/war/` holds the Alliance War node lists per tier: `TIER_1_NODES` in `tier-1.ts` (50 nodes). The app asks for a tier when a war opens and loads its nodes with `getWarNodes(tier)`. Only tier 1 is entered so far; `getWarNodes` throws for the others. Node data was entered by hand by the maintainer and has no external source. A test fails if a `[missing]` placeholder is left in the data.
