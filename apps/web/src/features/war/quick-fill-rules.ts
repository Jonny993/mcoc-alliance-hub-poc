import { WAR_NODE_COUNT } from "@mcoc/db/schema";

/** Picks of a quick-fill session: node number to champion id, or null for "cleared". */
export type Picks = Readonly<Record<number, number | null>>;

/** Champions picked on more than one node of the same battlegroup. */
export function duplicateIds(picks: Picks): Set<number> {
  const seen = new Set<number>();
  const duplicates = new Set<number>();
  for (const id of Object.values(picks)) {
    if (id === null) continue;
    if (seen.has(id)) duplicates.add(id);
    seen.add(id);
  }
  return duplicates;
}

const range = (from: number, to: number) =>
  Array.from({ length: Math.abs(to - from) + 1 }, (_, i) => from + Math.sign(to - from) * i);

/**
 * The nodes in the order they are walked, the way the map is filled in: 1 to 9, back from 18 to
 * 10, 19 to 27, back from 36 to 28, then the islands (left 40 to 42, right 37 to 39, centre 43 to
 * 45), the left column of the diamond (46, 48), its right column (47, 49) and the boss.
 */
export const NODE_ORDER: readonly number[] = [
  ...range(1, 9),
  ...range(18, 10),
  ...range(19, 27),
  ...range(36, 28),
  ...range(40, 42),
  ...range(37, 39),
  ...range(43, 45),
  46,
  48,
  47,
  49,
  WAR_NODE_COUNT,
];

/** The node `delta` places away in the walking order, staying inside the map. */
export function stepNode(node: number, delta: number): number {
  const index = NODE_ORDER.indexOf(node) + delta;
  return NODE_ORDER[Math.min(Math.max(index, 0), NODE_ORDER.length - 1)]!;
}

/** The next empty node after `node` in the walking order, wrapping to the first empty one. */
export function nextNode(node: number, filled: (n: number) => boolean): number {
  const from = NODE_ORDER.indexOf(node);
  for (let i = 1; i <= NODE_ORDER.length; i++) {
    const candidate = NODE_ORDER[(from + i) % NODE_ORDER.length]!;
    if (candidate !== node && !filled(candidate)) return candidate;
  }
  return stepNode(node, 1);
}

/** The first empty node in the walking order, or the first node when every one is filled. */
export function firstEmptyNode(filled: (n: number) => boolean): number {
  return NODE_ORDER.find((n) => !filled(n)) ?? NODE_ORDER[0]!;
}

/** Only what changed against the saved defenders: the picks that differ. */
export function changedPicks(
  picks: Picks,
  saved: Readonly<Record<number, number | undefined>>,
): { node: number; championId: number | null }[] {
  return Object.entries(picks)
    .map(([node, championId]) => ({ node: Number(node), championId }))
    .filter(({ node, championId }) => (saved[node] ?? null) !== championId)
    .sort((a, b) => a.node - b.node);
}

/** Most recent picks first, without repeats, to offer as shortcuts. */
export function recentIds(order: readonly number[], limit = 6): number[] {
  return [...new Set([...order].reverse())].slice(0, limit);
}
