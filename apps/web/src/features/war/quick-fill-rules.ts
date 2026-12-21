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

/**
 * The nodes in the order they are walked: path by path (path 1 is 1, 10, 19, 28; path 2 is 2, 11,
 * 20, 29; and so on up to path 9), then the islands (37 to 45), the left and right columns of the diamond (46, 48, 47, 49) and the boss.
 */
export const NODE_ORDER: readonly number[] = [
  ...Array.from({ length: 9 }, (_, column) =>
    [1, 2, 3, 4].map((row) => column + 1 + row * 9 - 9),
  ).flat(),
  // Islands three by three, then the diamond left column and right column (bottom to top), then the boss.
  ...Array.from({ length: 9 }, (_, index) => 37 + index),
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

const fold = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

/**
 * Champions whose name has every word typed, ignoring case, accents and punctuation ("spider man"
 * finds "Spider-Man"). Names that start with the first word come first.
 */
export function searchByName<T extends { name: string }>(
  champions: readonly T[],
  query: string,
  limit = 30,
): T[] {
  const words = fold(query).split(" ").filter(Boolean);
  if (words.length === 0) return [];
  const found = champions.filter((c) => {
    const name = fold(c.name);
    return words.every((word) => name.includes(word));
  });
  const first = words[0]!;
  return found
    .sort(
      (a, b) => Number(!fold(a.name).startsWith(first)) - Number(!fold(b.name).startsWith(first)),
    )
    .slice(0, limit);
}
