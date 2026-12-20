/**
 * Ordering by several criteria, each with a direction, kept in the URL as `key:direction,...`.
 * Shared by the roster and the champion catalog so both behave the same way.
 */
export type SortDirection = "asc" | "desc";
export interface SortCriterion<K extends string = string> {
  key: K;
  direction: SortDirection;
}

/** Reads `key:direction,...`; unknown or repeated keys are ignored, a missing direction is the natural one. */
export function parseSortParam<K extends string>(
  value: string,
  keys: readonly K[],
  natural: (key: K) => SortDirection,
): SortCriterion<K>[] {
  const seen = new Set<K>();
  const criteria: SortCriterion<K>[] = [];
  for (const item of value.split(",")) {
    const [rawKey, direction] = item.split(":");
    const key = keys.find((candidate) => candidate === rawKey);
    if (key === undefined || seen.has(key)) continue;
    seen.add(key);
    criteria.push({
      key,
      direction: direction === "asc" || direction === "desc" ? direction : natural(key),
    });
  }
  return criteria;
}

export const sortToString = (sort: readonly SortCriterion[]) =>
  sort.map((c) => `${c.key}:${c.direction}`).join(",");

/**
 * Click on a sort chip: a criterion that is not used yet becomes the first one; clicking it again flips
 * its direction, and a third click takes it out.
 */
export function cycleSort<K extends string>(
  sort: readonly SortCriterion<K>[],
  key: K,
  natural: (key: K) => SortDirection,
): SortCriterion<K>[] {
  const current = sort.find((c) => c.key === key);
  if (!current) return [{ key, direction: natural(key) }, ...sort];
  if (current.direction === natural(key))
    return sort.map((c) =>
      c.key === key ? { key, direction: c.direction === "asc" ? "desc" : "asc" } : c,
    );
  return sort.filter((c) => c.key !== key);
}

/** Sorts by the criteria in order; whatever they leave tied falls back to `tieBreak`. */
export function sortByCriteria<T, K extends string>(
  items: readonly T[],
  criteria: readonly SortCriterion<K>[],
  compareBy: Record<K, (a: T, b: T) => number>,
  tieBreak: (a: T, b: T) => number,
): T[] {
  return [...items].sort((a, b) => {
    for (const { key, direction } of criteria) {
      const result = compareBy[key](a, b);
      if (result !== 0) return direction === "asc" ? result : -result;
    }
    return tieBreak(a, b);
  });
}
