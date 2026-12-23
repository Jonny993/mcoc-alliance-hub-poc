# 0011. Champion catalog from the MCOC Wiki

- Status: Accepted
- Date: 2026-12-17

## Context

The app needs the full, current champion list without manual data entry (M3). Candidate sources: community sites (mcoc.gg, auntm.ai, MCOCHUB), the Marvel Contest of Champions Wiki on Fandom, and the game client files.

- mcoc.gg and similar sites have no public API and no stated terms for reusing their data.
- The wiki has a public MediaWiki API and licenses its text under CC BY-SA, which allows reuse with attribution.
- Data extracted from the game client is Kabam's material; Kabam's terms generally forbid extracting it. It stays out of the public repository and site (the "Game assets" spike may look at it offline, for personal use only).

## Decision

- `packages/game-data` imports champions from the wiki API (`Category:Champion` with class and tier categories).
- A playable champion is a page not in `Category:Unplayable`, with exactly one class category; trophy champions with no 6★/7★ tier (Doombot, Henchpool, Sentinelbot, Symbioid, Anti-Venomoid) are generic recruits and are left out.
- Each row keeps its source (`mcoc-wiki`, page id, page URL). The app credits the wiki on every page that shows its data.
- CI runs the import after the migrations on `develop` and `main`. It upserts by source id, never deletes, and writes nothing if fewer than 300 champions come back.
- Portraits: the app shows the champion portrait the wiki publishes on each page (`pageimages`, 256px), loaded from the wiki's image host, with a copyright notice (© Kabam and Marvel). The initials in the class colour remain as the fallback. No image is extracted from the game client.
- The portraits are never committed to this public repository. `pnpm --filter @mcoc/game-data assets:backup` keeps a private full-size copy in the git-ignored `.data/assets/` on the maintainer's machine, in case the wiki removes them.

## Consequences

- The catalog follows the wiki within one deploy; wiki mistakes show up in the app until the wiki is fixed.
- The import needs internet access to Fandom, so it runs in GitHub Actions, not in the agents' sandbox.
- If the wiki's images go away, the private backup can be served from storage the maintainer controls, after reviewing the licence question again.
- Abilities, synergies and relics will need more sources and their own decisions.
