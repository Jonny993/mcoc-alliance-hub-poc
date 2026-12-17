# Game data (`@mcoc/game-data`)

`packages/game-data` fills the catalog tables from community sources. The why is in [ADR 0011](../adr/0011-game-data-from-the-mcoc-wiki.md).

## Champions

Source: the [Marvel Contest of Champions Wiki](https://marvel-contestofchampions.fandom.com) (text under CC BY-SA), through its MediaWiki API.

1. `fetchChampionPages()` lists `Category:Champion` with the class, tier, unplayable and trophy categories, following the API's continuation.
2. `selectChampions()` keeps playable champions with exactly one class and reports the skipped pages with a reason (`unplayable`, `no-class`, `several-classes`, `trophy-recruit`).
3. `upsertChampions()` inserts or updates rows matched by `(source, source_id)`. Rows are never deleted.

```sh
pnpm --filter @mcoc/game-data import:champions --dry-run   # fetch and print, write nothing
pnpm --filter @mcoc/game-data import:champions             # write to DATABASE_URL (root .env)
```

The import stops without writing when fewer than 300 champions come back, so a broken source cannot shrink the catalog.

CI runs it after the migrations on every push to `develop` and `main` (job _Database migrations and game data_), so each environment refreshes its catalog on deploy.

## Tests

Unit tests use trimmed real API responses in `src/wiki/__fixtures__/`: continuation, categories split across batches, unplayable pages, trophy recruits and pages without a class.
