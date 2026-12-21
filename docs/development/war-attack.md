# War attack

`/war` plans the attack of an Alliance War ([#102](https://github.com/Jonny993/mcoc-alliance-hub-poc/issues/102)). It builds on the [defense](war-defense.md): the champions a member has on the season's defense never show up as attackers.

## Wars

- A season holds numbered wars: "War 3" in a season, "Prep 3" in an off season. **Open war** asks for the **tier** (pre-filled from the previous war, changeable before confirming) and the opposing alliance (free text). The tier is the same for the three battlegroups and becomes the season's current tier, which decides the node effects. Tiers 2 and 3 still use the tier 1 node list.
- **Settings** edits the tier, the opponent and the opposing bans, or deletes the war (confirmation).
- Wars of a closed season are read-only.

## Bans

- **Fixed bans** and **ban-immune champions** are set per tier in Admin → War season (_Bans per tier_). The number of fixed bans is the length of the list. A new season starts with a copy of the previous one.
- Each war adds up to five **bans of the opposing alliance** (_Settings_).
- A banned champion is not offered as an attacker, unless it is on the tier's immune list.
- The season also holds how many different champions an attacker brings (default 3, editable in the season settings: some seasons with alternative maps allow 2).

## Map and routes

Each battlegroup has its own 50-node map (`WarMap`). The map shows the opposing defender on each node (with the defender global badge, as in the defense) and a small badge with our planned attacker.

A player moves only **up**. The nodes 1 to 36 are nine vertical paths (path 1 = nodes 1, 10, 19, 28; path 2 = 2, 11, 20, 29; ...); a player may switch path going up (10 → 20). Islands (37-45) take one node per island; the diamonds climb vertically (46 → 48 → 50, 47 → 49 → 50) and never sideways. Islands, diamonds and the boss are not paths. A route that breaks these rules is shown in red (node, player card), never blocked: it is a plan.

The players panel lists each member with their **path** (the paths of their first two path nodes, such as "1/1" or "4/7"), fights and the champions to bring. Selecting a player dims the other nodes and offers "Copy fights"; "Chat message" copies the plan of the battlegroup as text.

## Node panel

Opposing defender (search the catalog), attacker (search a champion, then choose which member that owns it brings it; the list holds only champions someone can bring: not on their defense, not banned, not over the champions-per-member limit), the **fight strategy** text and a **YouTube link**, and the node effects of the war's tier plus the global of the defender or attacker. One attacker per node. Closing the panel with unsaved input asks before discarding it.

## Quick fill

The "Quick fill" button on the attack map (icon only on phones) opens a full-screen sheet to fill the opposing defenders of the battlegroup, made for a phone:

- A strip of the 50 nodes (1 to 45, then 46, 48, 47, 49 for the diamond and the boss 50 last), filled, empty or duplicated, to jump to any node, the current node with its champion, and one search field that keeps the keyboard open. The search ignores case, accents and punctuation ("spider man" finds "Spider-Man"). Arrow up and down move through the results and Enter picks the highlighted one (the first by default).
- Choosing a champion moves to the next empty node in that order. The last picks are offered as shortcuts. A champion picked on two nodes of the battlegroup is red, but saving is not blocked.
- Nothing is written until **Save**: the server action `saveWarDefenders` receives only the nodes that changed and writes `defender_champion_id`, never the attacker, strategy, video or deaths. Nodes left alone keep their saved defender; "Clear node" is explicit. The page behind the sheet is frozen while it is open (so it cannot scroll under the iPhone keyboard). The draft is kept in the browser (`localStorage`) until saved or discarded, and closing with unsaved changes asks first.

## Data

- `wars`: season, number, tier, opponent, `banned_ids`.
- `war_nodes`: one row per war, battlegroup and node with the defender champion, the attacker (member, champion, stars), strategy, video link, `deaths` and `bonuses_lost`. Deaths and the "all bonuses lost" flag (three deaths or more in the game) are stored but nothing edits or shows them yet: the statistics are a later issue.
- `season_tier_settings`: fixed bans and immune champions per season and tier.
- `seasons.attackers_per_member`.

## Permissions

Same rule as the defense: editable locally and on preview deployments, read-only in production until accounts exist (`features/defense/permissions.ts`).

## Not yet

Recording deaths and the war statistics, suggested counters, the video room, a spreadsheet upload or a pasted list of names that fills the maps in one go (the video import is tracked separately).
