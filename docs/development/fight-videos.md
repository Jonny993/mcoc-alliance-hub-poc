# Fight videos

Issue #322, roadmap M7, [ADR 0016](../adr/0016-fight-videos-on-youtube-without-a-telegram-bot.md). Members film their fights and upload them to YouTube; the app keeps only the link and plays it inside the app.

## Data

`fight_videos` (migration `0043`): the YouTube id and the start second, the defender, the counter (attacker), the node, the season number, an optional tier (1 to 3), an optional short description, the war it was added from, and the author. The season is kept as a number so a video outlives its season row. The migration copies the YouTube links that war nodes held (`war_nodes.video_url`) when the node had both a defender and an attacker; the column stays but is no longer read or written.

## Pages

- `/[alliance]/videos`: the defenders that have videos, as champion cards with the number of videos. One search ("strange hulkling node 3": every word must match the defender or the counter, a number is the node) and one **Filters** button (season, tier, node, defender class). A card opens the defender's page.
- `/[alliance]/videos/[champion]`: the defender's videos as `FightVideoCard`s, with a chip per node. Tapping a card plays it in place; there is no separate video page and no modal player. The shell's back arrow appears because the cards link with `data-back`.
- War node panel: a "Fight videos" section with the videos of the node's defender (this node's first) and an **Add video** button with the defender, the attacker and the node filled in.
- **Add video** is a `FormDialog`: link, defender, counter, node, tier, short description. The season is the open one (or the latest).

## Player

`FightVideoCard` (`@mcoc/ui/fight-video-card`) shows a poster first and loads nothing from YouTube until it is tapped. It then loads a `youtube-nocookie.com` iframe (`rel=0`, `autoplay=1`, `playsinline=0`, so iPhone opens it full screen). No library: the free ones wrap the same YouTube player. `apps/web/src/features/videos/youtube.ts` reads youtu.be, watch, shorts, live and embed links and nothing else.

## Rules

- Any member of the alliance can add a video; the author or an officer can remove it (a removed video stays on YouTube).
- At save, YouTube's oEmbed answers whether the video is public and embeddable; a clear 401/403/404 refuses the link, an unreachable YouTube does not.
- A video removed from YouTube later still shows its card; the player and the "Open on YouTube" link then show YouTube's own message.

## Versions and editing

Each video can carry the version of both champions (stars, rank, ascension), all optional: `fight_videos` has `defender_*` and `attacker_*` columns (migration 0044). The pencil on a video (author and officers, like remove) opens the same form as "Add video" without the link; the link, season and war do not change. Titles of the alliance's own YouTube channel follow "stars rank [Ascended] counter VS stars rank defender node #n", which a later import can read.

## Player

On iPhone Safari the player is prepared (paused) when a card is close to the screen and the tap calls `playVideo()`, so one tap is enough; elsewhere the tap loads the player with autoplay. The player is drawn at 960x540 and scaled to the card so YouTube starts in a higher quality (YouTube offers no way to force one). The small button on the poster plays inside the page instead of full screen.

## Importing videos from a file

`pnpm db:videos:import` adds the videos listed in `data/fight-videos.csv` (links and champion names
of public videos) to an alliance. On develop and production the GitHub workflow "Import fight
videos" does it (by hand: choose the database, start with Dry run). It only adds: a YouTube id already in the alliance is skipped, so running it
twice changes nothing, and it refuses to run on a host in `MOCK_PROTECTED_HOSTS`. Champions are found by
name; rows with an unknown champion or no node are listed and skipped. Options: `--dry-run`,
`--alliance <slug>`, `--file <path>`. Season and tier stay empty. It is a command, not a migration, so
it never runs on develop or production by itself.

## Guide and tours

The guide has a "Fight videos" topic (`features/guide/content.ts`). Two tours: `videos` on the list
and `videos-defender` on a defender's page (`features/guide/tours.ts`); the second is role-aware
(officers edit every video, members their own). Their popups follow the common rule: never over the
bottom menu, checked at 390x844 and 320x568.
