# Reference app: MCOC Alliance Hub

Notes from the analysis of `mcoc-alliance-hub.vercel.app`, carried out on 2026-12-17 with the owner's permission. Method: browsing the app as a regular player (read-only) and static analysis of its public JavaScript bundle with [REA](https://github.com/morluto/rea) (`analyze-javascript-application`).

The goal is to understand the product, not to copy its code or visual identity.

## Product

A multi-alliance platform for _Marvel Contest of Champions_ Alliance War, sold per season per alliance (Élite €15, Leggenda €50 with an expert-made plan). Invite-only accounts; one private space per alliance.

### Screens (per alliance, `/a/[slug]/…`)

| Route                  | Purpose                                                                                                                                                                                                                                                           |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `plan`                 | War plan: war selector (Prep 1–12, wars), season archive, BG1–3 with filled-node counters, 50-node map grouped in steps (Step 1, Step 2, Islands, Diamonds, Boss), per-player paths, "my fights", copyable chat message, Telegram share, season global node, bans |
| `difesa`               | Defense planning: import previous season's defense, saved defenses, defender diversity, "placed by", R5/R4 count per player                                                                                                                                       |
| `counter`              | Alliance counters per defender and node, 4-step wizard                                                                                                                                                                                                            |
| `video`                | Fight video archive (season, map, node, counter vs defender, author) via Telegram                                                                                                                                                                                 |
| `roster`               | Rosters per member, filters by stars, rank, ascension, class                                                                                                                                                                                                      |
| `membri`               | Members and invites, BG assignment, planners per BG, roles                                                                                                                                                                                                        |
| `stats`                | Roster statistics: class radar, top champions, war & groups                                                                                                                                                                                                       |
| `campioni`, `reliquie` | Champion (334) and relic (145) catalogs                                                                                                                                                                                                                           |
| `aiuto`, `guida`       | Staff chat (tickets) and onboarding guide                                                                                                                                                                                                                         |

Plus `/dashboard` (my alliances), `/account` (profile, push notifications, Telegram link, linked accounts) and a hidden `/admin` area (alliances, users, season, champions, counters, requests, videos, live analytics).

## Technology

- Next.js 16 App Router (Turbopack), hosted on Vercel.
- Reads through React Server Components; **no JSON API for app data**.
- Writes through **Server Actions** (forms with hidden inputs); named actions seen in the public bundle: `scegliAccount`, `passaAccount` (linked-account switching).
- Home-made analytics: `POST /api/analytics/ping` (session id in `sessionStorage`, 20-minute idle timeout, device id in `localStorage`), `GET /api/analytics/online` for the "users online" popover; admins excluded by cookie.
- PWA: service worker `/sw.js`, install prompt handling (including iOS).
- Plan tiers gate menu entries (roster, help, members and guide always available).
- Champion images served as static files.
- No client-side reference to the database or payment provider: both are server-side only. Payments appear to be handled manually through Telegram.

## Telegram video flow

Each account is linked to a bot. Players send fight videos to the bot, which associates them with the app (node, defender, counter). Clicking a video in the app opens the bot chat, and the bot re-sends the video. Videos are stored only on Telegram's cloud (the bot keeps Telegram `file_id`s).

## Observed pain points

- Several pages show a loading state for seconds.
- Destructive actions (e.g. "Empty BG1") apply immediately, with no undo or history.
- Concurrent planners overwrite each other; no real-time collaboration.
- Many icon buttons have no accessible name.
- Game data (names, abilities, synergies, images) has to be maintained manually.

These feed the [roadmap](../ROADMAP.md), especially M3 and M8.

## Limitations of this analysis

- Route chunks of authenticated pages and server code were not available.
- No public source maps.
- The database schema is inferred from the UI (see the [architecture overview](../architecture/overview.md)).
