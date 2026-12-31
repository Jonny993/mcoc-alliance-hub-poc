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

## Weekly refresh

The workflow `.github/workflows/weekly-refresh.yml` runs every Thursday at 06:17 in Rome, started by cron-job.org ([Scheduled jobs](../process/scheduled-jobs.md)), and can be started by hand from the Actions tab. For each environment it imports the champions, downloads only the portraits missing from the Blob store (`assets:backup --skip-in-blob`), optimizes and uploads them. Nothing is committed and files already in the store are not downloaded again, unless the wiki portrait of that champion changed since the last backup (the run then lists it, and it must be uploaded with `--only=... --force`). Champions with no recorded source are listed, never accepted silently.

- A run starts from the workflow on the default branch, `develop`, so the workflow lives there; each job checks out its own branch (`develop`, `main`).
- `develop` always runs. `production` runs only when the repository variable `WEEKLY_REFRESH_PRODUCTION` is `true`; set it once `main` is in use.
- Each GitHub environment (`develop`, `production`) needs the secrets `DATABASE_URL` and `BLOB_READ_WRITE_TOKEN` (from the Vercel Blob store; the same token in both).
- Vercel Blob's free plan allows 2,000 Advanced Operations (every upload and every listing; reads do not count) and blocks the store for 30 days past that. So a run sends only what changed and lists the store once: the steps share the listing through `BLOB_LISTING_CACHE` (restores ask for the `snapshots/` prefix only).
- A run is skipped when another one already succeeded today (UTC), whatever started it: cron-job.org, a second start or a manual one. Start it by hand with the input `force` to run anyway.
- When a run fails, the job "Report failure" opens or updates the issue "Weekly champion refresh failed" with the run link.
- Usage notes: the champion import also reads three sections of each wiki page, "Mechanics", "Attacker Summary" and "Defender Summary", as plain text (links and markup removed, bullets kept as `* `) into `champions.usage_mechanics`, `usage_attacker` and `usage_defender`. Most pages have Mechanics, only some have the two summaries; a missing section is null. The champion details show them as "How to use". The source and licence (CC BY-SA) are credited in one line at the end of Settings (`features/settings/credits.tsx`); no other page or dialog carries a credit.
- Stats and relics (second source): `pnpm --filter @mcoc/game-data import:gg` (run by `pnpm db:refresh`, CI and the weekly refresh right after the champion import) downloads nine static JSON files from mcoc.gg (champions, relics, relic abilities and attributes, abilities, immunities, tags, synergies, stat focus): numbers and game text. It writes `champion_stats` (base stats and stat focus; the rank is computed when shown), `champion_synergies` (given and received, with the partner champions), `relics` and `champion_relics` (best pick first, with the Battlecast ability and attributes to pick), the champion's "how to play" rotations (`html/howtoplay/<image>.html`, about one champion in five has one; moves are stored as `{Special 2}`) the basic hits and the kit (`json/champions/<image>.json`, one request per champion: the champion's own text in titled blocks, plus the ability, immunity, reaction and counter tiles that point into it, with their glossary, kit lines, synergy and the champions it is strong or weak against), and sets `champions.tags` and `abilities` wherever mcoc.gg lists them (it comes first; the wiki's stay for champions it lists nothing for; immunities become "<Name> Immunity"; only playstyle, alignment and origin tags are used). The wiki's "How to use" notes are shown only for champions without a rotation. Champions are matched by slug with a few aliases; source rows with no wiki page (class variants of bots) are listed and skipped. It never deletes champions and stops without writing if the source looks incomplete. It also writes `game_effects` (icon and the game's explanation of each ability, immunity and stat focus) and the towers rating. Relics also get their release day and their prestige per rarity and rank (`pi_72` is 7★ rank 2, at signature 200; a 0 in the source is stored as null, not known). Relic art and the effect icons are Kabam art: `assets:backup` saves them to `.data/assets/relics/` and `.data/assets/gg-icons/`, `assets:optimize` makes 256px WebP and `assets:upload` sends it to the private Blob store (`relics/<image>.webp`, `gg-icons/<icon>.svg`, only what the store lacks), like the portraits; nothing is committed. Run it after `import:champions`, which writes the wiki's tags and abilities first.
- A busy wiki: when it answers `maxlag` (its servers are behind) or 429/503, the wiki calls ask again, up to five tries, waiting as long as its `Retry-After` header says (a growing pause without it, 30 seconds at most). Other errors fail at once.
- Ascension limits are not refreshed: the wiki only has the ascendable flag. The hub admin sets the highest level for 7★ and for 4★ to 6★ in **Game settings** (stored in `app_meta`, defaults A4 and A1). The database accepts up to A9. Screenshot imports only read the digits 1 to 4.

## Saved copies of the source

Whatever a source serves is also kept by us, in case the site changes or closes (Jonathan's ask,
2026-12-26). `src/snapshot/store.ts` is the reusable mechanism: `store.fetch(name, load, validate)`
runs the download, saves a good answer, and returns the last good copy when the site fails or
answers empty or broken (a good copy is never overwritten by a bad answer). Another importer, such
as the prestige one, only has to pass its own `load` and `validate`.

- Folder: `.data/assets/optimized/snapshots/` (git-ignored, never committed: the repository is
  public). `assets:upload` sends it to the private Blob store under `snapshots/`, replacing only
  the files whose content changed (it compares with a hash recorded when the copy was restored or last
  uploaded, or with the size in the store's listing). `import:gg` restores missing copies from the store first (needs the token), so the
  weekly job still works if mcoc.gg is down.
- Saved by `import:gg`: the data files (`mcoc-gg-<name>.json`), every champion kit
  (`mcoc-gg-kits.json`), the how-to-play pages (`mcoc-gg-howtoplay.json`), and the page itself:
  stylesheet, template and scripts (`mcoc-gg-page-*`, which hold the colours and section order).
- Saved by `import:prestige`: `kabam-prestige.json`, the champion list, the shared file and every champion file as served, with their entity tags. A file is skipped only when both the database and the saved copy hold the same version; when the site or one file fails, the saved copy is used.
- The art and icons were already kept the same way (`assets:backup`, private Blob).

## Tags and abilities

The wiki groups its champion categories: subcategories of `Category:Champion Tags` and `Category:Origin` become `champions.tags` (alignment, size, playstyle, affiliations, origin), subcategories of `Category:Ability` become `champions.abilities` (abilities, immunities, resistances). Everything else (class, tiers, maintenance categories) is ignored. The champion dialog in the app splits them into Playstyle, Abilities, Immunities, Resistances and Tags.

## Portraits

Each champion row stores `image_url`, the portrait the wiki shows on the champion page (Kabam art). The app loads it from the wiki's image host and falls back to the initials.

A private, full-size copy of the portraits and the six class icons can be kept on your machine, never in git:

```sh
pnpm --filter @mcoc/game-data assets:backup           # downloads what is missing to .data/assets/
pnpm --filter @mcoc/game-data assets:backup --force   # downloads everything again
pnpm --filter @mcoc/game-data assets:backup --refresh=captain-marvel   # downloads one champion's wiki portrait again
```

It writes `.data/assets/champions/<slug>.<ext>` and `.data/assets/classes/<class>.<ext>`, plus `.data/assets/icons/global.<ext>` (the war "global" marker, from the wiki's `File:Global_node.png`), each folder with a `manifest.json`. The wiki's globe is only a stand-in: an `icons/global.<ext>` file you put there yourself (the in-game green marker) is kept, and not replaced unless you pass `--force`. Portraits come from the wiki, with mcoc.gg as a fallback when the wiki refuses a file; the class icons are the colour SVGs from mcoc.gg. The script lists every file it could not download.

To shrink them for the app (portraits to 320px WebP, class icons kept as SVG) into `.data/assets/optimized/`:

```sh
pnpm --filter @mcoc/game-data assets:optimize           # converts what is missing
pnpm --filter @mcoc/game-data assets:optimize --force   # converts everything again
```

`.data/` is git-ignored. Do not commit these files; they only leave your machine through the storage upload described in the issue "serve portraits and class icons from our own storage".

### How the app serves the art

The app asks for `<base>/champions/<slug>.webp` and `<base>/classes/<class>.svg` and `<base>/icons/global.webp` (the global marker; the app shows a plain globe symbol while it is missing), where `<base>` is `ASSET_BASE_URL` (a storage URL with the same layout as `.data/assets/optimized`) or, when unset, the local `/assets` route that serves `.data/assets/optimized` straight from disk. Local and deployed code are the same; only the base URL differs.

- A portrait that fails to load falls back to the wiki image stored in `champions.imageUrl`, then to the initials (`ChampionPortrait` in `@mcoc/ui`). A champion released after the last backup therefore still shows its portrait.
- A class icon that fails to load falls back to the symbol of the class.
- Deployed environments have no `.data/`. There the `/assets` route reads the files from a **private** Vercel Blob store when one is connected (`BLOB_STORE_ID` or `BLOB_READ_WRITE_TOKEN` is set), and streams them to the browser. Blob URLs are never handed to the browser, so the store stays closed to direct links.
- Leave `ASSET_BASE_URL` unset everywhere (local and deployed): the route is the same in both.

### Uploading the art to Vercel Blob

Run once per store, and again after `assets:optimize` adds new champions (files already in the store are skipped).

1. On Vercel, open the project, go to **Storage**, choose **Create Storage**, then **Blob**, and set the access to **Private**. Connect it to the project for Production and Preview. Vercel adds the store's credentials to those environments by itself.
2. Copy the store's read-write token from the Blob store page in the Vercel dashboard (**Settings** or **.env.local** tab, variable `BLOB_READ_WRITE_TOKEN`). Put it in the root `.env` on your machine, as `BLOB_READ_WRITE_TOKEN=...`. Never paste it in chat, issues, pull requests or logs.
3. From the repository root, in Git Bash:

```sh
pnpm --filter @mcoc/game-data assets:upload --dry-run   # lists what would be uploaded
pnpm --filter @mcoc/game-data assets:upload             # uploads with access "private" (the default)
pnpm --filter @mcoc/game-data assets:upload --force     # re-uploads everything (overwrites)
pnpm --filter @mcoc/game-data assets:upload --only=champions/captain-marvel.webp --force   # replaces just that file
```

`--access=public` is only for a public store; the access must match the store. The script uploads `champions/*.webp` and `classes/*.svg` under the same paths the app asks for.

4. Deployed preview and production read the store automatically through the connected credentials. Nothing else to set.
5. Check: open a champion on the preview deployment and a class icon; the image must load from `/assets/...`, not from the wiki. A champion missing from the store still shows its wiki portrait, then its initials.

- Storybook serves the same folder, so the Game stories show the original class icons.

## Tests

Unit tests use trimmed real API responses in `src/wiki/__fixtures__/`: continuation, categories split across batches, unplayable pages, trophy recruits and pages without a class.

## War nodes

`src/war/` holds the Alliance War node lists per tier: `TIER_1_NODES` in `tier-1.ts` (50 nodes). The app asks for a tier when a war opens and loads its nodes with `getWarNodes(tier)`. Only tier 1 is entered so far: tiers 2 and 3 reuse its list as a template until the real lists arrive (replace their entries in `war/index.ts`). The web app reads them through `@mcoc/game-data/war`. Node data was entered by hand by the maintainer and has no external source. A test fails if a `[missing]` placeholder is left in the data.

### The relics section

`/commons/relics` shows every relic of the source; nothing there is uploaded or owned by a player.

- The list is read without the effect texts and, on Vercel, kept for an hour (`features/relics/queries.ts`), so a new import shows within the hour. The details of a relic are read when it is opened.
- The source writes a value that grows as a range (`[8 - 12]`), without saying which rarity and rank gives which value: the page shows the two ends and says so.
- **Estimate:** the innate ability of a Statcast raises its other values by "[0.38 - 75]%". An even step per signature level (75 / 200 = 0.375) gives exactly those two ends, so the levels in between are worked out that way (`signatureBonus` in `features/relics/values.ts`) and marked "Estimate" on the page.
- A card in the list shows what the relic gives at its highest rarity (`relicBoosts` in `features/relics/filters.ts`): the two stats of a Statcast, or the three places of a Battlecast (one ability, two attributes) filled with the ones most often recommended to champions. The details list every choice.
- "Pick it" counts come from the picks recommended with each champion. Attributes picked from outside the relic's own list are shown without values, because the source has several attributes with the same name and different values.
