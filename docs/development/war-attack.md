# War attack

`/war` plans the attack of an Alliance War ([#102](https://github.com/Jonny993/mcoc-alliance-hub-poc/issues/102)). It builds on the [defense](war-defense.md): the champions a member has on the season's defense never show up as attackers.

## Wars

- A season holds numbered wars: "War 3" in a season, "Prep 3" in an off season. **Open war** asks for the **tier** (pre-filled from the previous war, changeable before confirming) and the opposing alliance (free text). The tier is the same for the three battlegroups and becomes the season's current tier, which decides the node effects. Tiers 2 and 3 still use the tier 1 node list.
- A war has an optional **result** (won, lost, drawn). Opening the next war of the season asks how the previous one ended ([#128](https://github.com/Jonny993/mcoc-alliance-hub-poc/issues/128)).
- **Settings** edits the tier, the opponent, the result and the opposing bans, or deletes the war (confirmation).
- **Closed wars.** Opening a war closes the ones before it ([#173](https://github.com/Jonny993/mcoc-alliance-hub-poc/issues/173)): the map keeps the names, nodes and fights can still be opened, copied and exported, but nothing can be inserted or changed, and the usable champions and the filters are gone. Officers and the admin can **Reopen** a war (deaths and results are often entered late) and close it again; opening another war closes it anyway. Wars of a closed season cannot be reopened.

## Battlegroups of a war

Opening a war records who is in which battlegroup ([ADR 0013](../adr/0013-battlegroups-recorded-per-war.md)). In that war a member can be assigned in that group only, whatever happens in Members: as in the game, a move counts from the next war. A member removed and brought back during the war continues in their earlier group; a newcomer goes into the group they are placed in.

The defense follows the war in progress only in a season war while its attack is on; after the attack ends, and always in an off season, it follows today's battlegroups (an exception to the rule above, listed in [ADR 0013](../adr/0013-battlegroups-recorded-per-war.md#exceptions)). Opening the next war takes the defenders of whoever changed group off the old map (they are not placed again), and the war and defense pages ask to assign their new defense until they have five.

## Bans

- **Fixed bans** and **ban-immune champions** are set per tier in the War season page (_Bans per tier_). The number of fixed bans is the length of the list. A new season starts with a copy of the previous one.
- Each war adds up to five **bans of the opposing alliance** (_Settings_).
- A banned champion is not offered as an attacker, unless it is on the tier's immune list.
- The season also holds how many different champions an attacker brings (default 3, editable in the season settings: some seasons with alternative maps allow 2).

## Map and routes

Each battlegroup has its own 50-node map (`WarMap`). The page opens on the battlegroup of the signed-in player (BG1 without one), then on the tab last picked, as in the defense. The map shows the opposing defender on each node (with the defender global badge, as in the defense) and a small badge with our planned attacker.

A player moves only **up**. The nodes 1 to 36 are nine vertical paths (path 1 = nodes 1, 10, 19, 28; path 2 = 2, 11, 20, 29; ...); a player may switch path going up (10 → 20). Islands (37-45) take one node per island; the diamonds climb vertically (46 → 48 → 50, 47 → 49 → 50) and never sideways. Islands, diamonds and the boss are not paths. A route that breaks these rules is shown in red (node, player card), never blocked: it is a plan.

The players panel, under the plan status, counts the deaths of the battlegroup: all of them, and the counting ones (up to three per node).

**Show nodes without player** dims every node that has a player, so the open ones (with or without a counter) stand out. When choosing the player of a counter, members who already bring that champion are listed first, and those whose other fights rule the node out (same row of the paths, same island, other diamond column) are not listed.

The **pencil** on a player card (or an empty champion slot) opens that player's **team**: add the champions they bring, with no node needed (one may come only for its synergy), and remove them. A champion assigned to a node is in the team automatically; from the panel the player can be taken off a node (the counter stays). Nodes are assigned from the map. The champions-per-member limit counts both. Changes are a draft until **Save team** (`saveWarTeam` writes them in one transaction); closing with unsaved changes asks first.

The players panel lists each member with their **path** (the paths of their first two path nodes, such as "1/1" or "4/7"), fights and the champions to bring. Selecting a player dims the other nodes and offers "Copy fights"; "Chat message" copies the plan of the battlegroup as text.

## Node panel

Opposing defender (search the catalog), attacker (search a champion, then choose which member that owns it brings it; the list holds only champions someone can bring: not on their defense, not banned, not over the champions-per-member limit), the **fight strategy** text and the node's **fight videos** (see [Fight videos](fight-videos.md)), and the node effects of the war's tier plus the global of the defender or attacker. One attacker per node. Closing the panel with unsaved input asks before discarding it. It is the shared [working panel](ui.md#working-panels), like quick fill, the player team and the defense node: the save button stays in sight, an empty node opens on the search and a filled one does not open the phone keyboard.

The top of the page shows the result of the selected war (won, lost, drawn or not set yet).

## Attack info and clean counters

The node panel has two tabs, **Plan** and **Attack info**. Attack info records the **deaths** of each champion the player of the node brings (the node's attacker, their other attackers of this war, and anyone already recorded). A node has three attack bonuses and every death loses one, whoever dies; _Bonuses left_ is calculated, not editable. Above the players, _Deaths_ is every death of the battlegroup and _Counting_ stops at three per node: the ones that cost a bonus. Nodes with deaths show three crosses on the map, one per bonus: red once lost. The exported "Players and assignments" image shows them above the champion (the map image does not). Both images are titled `<alliance> VS <opponent>, Tier <n>, BG<n> Attack`; the opponent is left out while the war has none.

In the Plan tab, **No deaths here before** suggests champions that attacked the same defender on the same node in earlier wars of the alliance without dying. Only wars **with a result** count: there, a planned counter without recorded deaths means zero deaths. Seasons with the current globals (compared by name) rank first, the others are labelled _Other globals_. Only champions somebody can still bring are listed. This ordering is provisional: the ranking will be revisited with the suggestion algorithm.

## Quick fill

The "Quick fill" button on the attack map (icon only on phones) opens a full-screen sheet to fill the opposing defenders of the battlegroup, made for a phone:

- A strip of the 50 nodes in the order the map is filled in (1 to 9, back from 18 to 10, 19 to 27, back from 36 to 28, the islands (left 40 to 42, right 37 to 39, centre 43 to 45), then 46, 48, 47, 49 for the diamond and the boss 50 last), filled, empty or duplicated, to jump to any node, the current node with its champion, and one search field that keeps the keyboard open. The search is the shared champion search (see `champion-match` in the UI docs). While something is typed the node strip is hidden and the node card shrinks to one line, so more room is left for the list above the keyboard. Arrow up and down move through the results and Enter picks the highlighted one (the first by default).
- Choosing a champion moves to the next empty node in that order. The last picks are offered as shortcuts. A champion picked on two nodes of the battlegroup is red, but saving is not blocked.
- Nothing is written until **Save**: the server action `saveWarDefenders` receives only the nodes that changed and writes `defender_champion_id`, never the attacker, strategy or deaths. Nodes left alone keep their saved defender; "Clear node" is explicit. The page behind the sheet is frozen while it is open (so it cannot scroll under the iPhone keyboard). The draft is kept in the browser (`localStorage`) until saved or discarded, and closing with unsaved changes asks first.

## Data

- `wars`: season, number, tier, opponent, `banned_ids`.
- `war_players`: the battlegroup of every member in a war. `wars.reopened_at`: set while an earlier war is open again.
- `war_nodes`: one row per war, battlegroup and node with the defender champion, the attacker (member, champion, stars), strategy. The `deaths`, `bonuses_lost` and `video_url` columns are unused: videos live in `fight_videos`.
- `war_node_deaths`: deaths per node and champion; a champion without deaths has no row.
- `war_team_champions`: champions added to a member's team in a war.
- `wars.result`: `won`, `lost`, `drawn` or empty.
- `season_tier_settings`: fixed bans and immune champions per season and tier.
- `seasons.attackers_per_member`.

## Permissions

Same rule as the defense: editable locally and on preview deployments, read-only in production until accounts exist (`features/defense/permissions.ts`).

## Not yet

War statistics, a suggestion algorithm, the video room, a spreadsheet upload or a pasted list of names that fills the maps in one go (the video import is tracked separately).
