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

/** The node after `node`, wrapping to the first empty node when the end is reached. */
export function nextNode(node: number, filled: (n: number) => boolean): number {
  for (let n = node + 1; n <= WAR_NODE_COUNT; n++) if (!filled(n)) return n;
  for (let n = 1; n <= node; n++) if (!filled(n)) return n;
  return Math.min(node + 1, WAR_NODE_COUNT);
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
