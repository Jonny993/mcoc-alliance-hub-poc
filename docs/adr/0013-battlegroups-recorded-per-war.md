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
