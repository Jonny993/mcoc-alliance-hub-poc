# War defense

`/defense` plans the defense of an Alliance War season before the attack ([#93](https://github.com/Jonny993/mcoc-alliance-hub-poc/issues/93)). The attack phase will exclude the champions placed here. Seasons and globals are managed in `/<slug>/season` (**War season**, in the Admin group of the menu, for officers and the hub admin).

## Seasons

- A **season** is the same for the three battlegroups and numbered (72). Only one is open at a time. An **off season** (the wars between the end of a season and the war before the next one) is a season of its own, with the number of the season it follows; it does not count for the rating but shares the globals of that season.
- Fields: number, kind, optional start and end dates and planned wars (default 12, changed by admin or officer when Kabam shortens it). Starting a season opens no war. The season also keeps the **current tier**, which decides which node list the defense shows: it is carried over from the previous season (tier 1 for the first) until opening a war, which will set the tier, exists.
- **New Season** closes the open one and opens the next with the **defense and the globals of the previous season copied in**, ready to change. Defenders that no longer fit (the player moved or left, no longer owns the champion, has more than five) are left out and counted.
- **Edit the current season** in `/<slug>/season`: type, number, planned wars and dates. Saving asks for a confirmation that lists what changes (for example "Planned wars: 12 → 10"). **Delete season** removes it with its defense and globals after a confirmation; if it was the open season, the newest remaining one is reopened.
- The page opens on the battlegroup of the signed-in player (BG1 without one). Once another tab is picked, the page comes back to it on that device (a cookie per page and player).
- Closed seasons stay available in `/defense` and `/<slug>/season`, read-only.

## Defense

- One defense per season (it also holds for its off season), editable while the season is open. Each **battlegroup** has its own: 50 nodes on the classic map, 10 players with 5 defenders each. An officer picks the player and the champion of every node. It is indicative: players place the defenders in the game. The defense of a group can be exported as a PNG image for them.
- The node panel offers only the members of that battlegroup, only the highest rarity of each champion they own, and never a champion that member already has on defense. A member keeps at most 5 defenders.
- While the attack phase of the latest war is on, the battlegroups are [the ones of that war](war-attack.md#battlegroups-of-a-war), not those of Members. In an off season, or once its attack end time has passed, the defense follows the battlegroups of Members, so a player who moved can be placed in the new group before the next war opens (the page lists who still has to be placed). The war itself stays as it was opened; when the next war opens, the defenders of players who moved are removed from the old map.
- **Duplicates.** The same champion on two nodes of a battlegroup is allowed in planning but shown in red (node, map ring, image export). Saving it asks for confirmation, and so does exporting a group that has duplicates: 50 unique defenders per group earn full participation points.
- **Auto-fill.** "Auto-fill" on the battlegroup fills its empty nodes at random after a confirmation: every player goes up to five, only with champions they do not already defend with, preferring champions not yet on the map (it stops rather than make a duplicate). Defenders already placed stay. Handy to try the planner with the mock alliance.
- **Import.** "Import the defense of" copies another season's defense into the open one, for the battlegroup on screen or for all three, replacing what is there after a confirmation.
- Confirmations: removing a defender, clearing a battlegroup and removing a global always ask; closing a dialog or the node panel with unsaved input asks before discarding it.

## Globals

Each season has an attack and a defense **global**: a name (such as "Genesis (2026) - 3"), the effect lines as printed, and the champions it applies to (a defender set for the defense global, an attacker set for the attack global). The wiki import does not carry Kabam's season tags (such as #Genesis2026), so the champions a global applies to are **picked by hand** in `/<slug>/season` (searchable list, inherited by the next season); the tag is optional and, when given, also matches a champion whose catalog tags contain it ( tags are compared without case, spaces or `#`. The defense page shows a globe badge on affected defenders on the map, and their node panel lists the global's effects after the node's own. The attack global is stored for the attack phase. Globals are informational: the app does not compute with them.

## Node effects

The node panel shows the abilities of the node for the season's current tier, read from `@mcoc/game-data/war`. Tiers 2 and 3 use the tier 1 list as a template until their real lists are entered (`packages/game-data/src/war/index.ts`).

## Data

Tables `seasons`, `season_defenders` (unique per season, battlegroup and node; stores member, champion and stars) and `season_globals` (unique per season and side). Defenders point at the champion and star level, not at the roster entry, so editing a roster later does not move the map.

## Permissions

Same rule as `/admin` and the roster: editing is open locally and on preview deployments, read-only in production until accounts and roles exist (`features/defense/permissions.ts`). Later admin and officers edit seasons, globals and the defense.

## Not yet

The attack phase is in [War attack](war-attack.md). Suggested defenders per node, prefill from the "On war defense" icon of the My Champions screenshot.
