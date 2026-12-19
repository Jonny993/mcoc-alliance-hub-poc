# War defense

`/defense` plans the defense of an Alliance War before the attack ([#93](https://github.com/Jonny993/mcoc-alliance-hub-poc/issues/93)). The attack phase will exclude the champions placed here.

## Rules

- A **war** has a tier (1 to 3). Opening a war pre-fills the tier of the previous war; it can be changed before confirming. Tiers 2 and 3 use the tier 1 node list until their real lists are entered (`packages/game-data/src/war/index.ts`).
- Each **battlegroup** has its own defense: 50 nodes on the classic map, 10 players with 5 defenders each. An officer picks the player and the champion of every node. The result is indicative: players place the defenders in the game. The defense of a group can be exported as a PNG image for them.
- The node panel offers only the members of that battlegroup, only the highest rarity of each champion they own, and never a champion that member already has on defense. A member keeps at most 5 defenders.
- **Duplicates.** The same champion on two nodes of a battlegroup is allowed in planning but shown in red (node, map ring, image export). Saving it asks for confirmation, and so does exporting a group that has duplicates: 50 unique defenders per group earn full participation points.
- **Bans.** The opposing alliance's bans are stored per war: 2 fixed bans and up to 5 more. Banned champions cannot be used in attack, whether or not they are on defense. (The attack phase will read `war_bans`.)
- Confirmations: removing a defender, clearing a battlegroup, deleting a war or a ban always asks; closing the node panel with an unsaved choice asks before discarding it.

## Saved defenses and import

- **Import.** The panel "Saved defenses and import" copies a defense into the open war from another war (the previous season is first in the list) or from a saved defense, for the battlegroup on screen or for all three. It replaces what the target has there, after a confirmation. Defenders that no longer fit are skipped and counted: the player moved to another battlegroup or left, no longer owns that champion at those stars, or already has five.
- **Save.** "Save current defense" stores the defenders of all three battlegroups under a name (`saved_defenses`, `saved_defense_nodes`). Saved defenses can be loaded into any war and deleted (with confirmation); wars are never touched by that.

## Data

Tables `wars`, `war_defenders` (unique per war, battlegroup and node; stores member, champion and stars) and `war_bans`, all removed with their war. Defenders point at the champion and star level, not at the roster entry, so editing a roster later does not move the map.

## Permissions

Same rule as `/admin` and the roster: editing is open locally and on preview deployments, read-only in production until accounts and roles exist (`features/defense/permissions.ts`). Later only officers and the admin edit.

## Not yet

Suggested defenders per node, prefill from the "On war defense" icon of the My Champions screenshot, node effects in the node panel, and the attack phase.
