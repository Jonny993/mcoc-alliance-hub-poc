# War plan

The War plan page (`/war`) follows the reference app: plan selector, battlegroup tabs, the war's bans, the classic 50-node map, the node panel and the battlegroup players.

## Data

`war_plans` (migration `0004`): `name` ("Prep 1"…), `map` (`classic`), `season`, and `data`, one JSON document:

```ts
{
  bans: string[];            // champion slugs, up to 6, shared by the three battlegroups
  tactic?: string;           // season tactic or global note
  battlegroups: [{ nodes: { "1": { defender?, attacker?, player?, strategy?, videoUrl? }, … } }, …×3]
}
```

The app reads it through `readPlanData()`, which drops anything invalid instead of failing, and writes it through server actions validated with Zod (`features/war/actions.ts`). Champions are referenced by catalog slug.

## Map

`features/war/map.ts` holds the classic layout (boss 50; diamonds 48–49 / 46–47; islands 43–45, 40–42, 37–39; step 2 28–36 over 19–27; step 1 10–18 over 1–9) and derives each step node's path (column 1–9). A player's "Path a/b" is their step 1 path and step 2 path.

## URL state

`/war?plan=<id>&bg=<1-3>&node=<1-50>`: the node opens the side panel, so a node can be linked and Back closes it.

## My fights

Players pick their in-game name once per device ("I am"). Their nodes are highlighted, "My fights" dims the others, and the bar lists their nodes and the attackers to bring. Stored in `localStorage`; it becomes the signed-in member with accounts (M4).

## Editing

Plans are editable locally and on preview deployments (behind Vercel login). Production is read-only until accounts and alliance roles exist (M4). Node effects, alliance members and rosters come with later milestones.
