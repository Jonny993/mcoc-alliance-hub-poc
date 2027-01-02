# 0013. Battlegroups recorded per war

- Status: Accepted
- Date: 2026-12-24

## Context

A member has one battlegroup in `alliance_members`, and the war pages read it. After a move, the fights the member had in earlier wars lost their player, and saving such a node dropped the name. In the game, a change of battlegroup takes effect from the next war.

## Decision

- A table `war_players` holds the battlegroup of every member in a war. Everything about a war reads it, on the pages and in the server actions.
- **Database triggers** write it: when a war is added, when a member joins or comes back while a war is in progress, and when deleting a war or season puts an earlier war back in progress. Members are written from several places (forms, CSV import, invites, re-enabling, scripts), and none of them has to remember it.
- Wars that existed before are filled in by the migration: from the fights where there are some, from the current battlegroup otherwise.

## Consequences

- A move never changes what an existing war shows.
- The triggers are written by hand in the migration; Drizzle's schema does not describe them.

## Exceptions

The rule "a move counts from the next war" is the game's. The app deliberately bends it in one place, the **defense** (the war pages never change), so that an officer can plan without waiting (2027-01-02, issue 348):

- The defense follows the recorded battlegroups only in a **season** war and only **while its attack is on**. Once the attack end time has passed, or in an **off season** (where changes are frequent and the war does not count for the rating), it follows the members' current battlegroups.
- The war itself stays frozen in every case: its fights, paths and names are those of the group it was opened with.
- Opening the next war still removes the defenders of players who changed group from the old map; defenders placed early in the new group stay.
- The code is in `groupsFrozen` (`features/war/rules.ts`), used by `getSeasonGroups` and `getGroupChange`.

Add any further exception here, so that this list stays the one place that says where the app differs from the game.
