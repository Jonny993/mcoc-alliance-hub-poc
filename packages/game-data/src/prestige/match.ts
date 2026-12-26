/** One entry of the source's champion list. */
export interface PrestigeListEntry {
  id: string;
  name: string;
}

export interface CatalogEntry {
  id: number;
  name: string;
}

/** Lowercase letters and digits only, so "Spider-Man (Pavitr)" and "SPIDER-MAN  PAVITR" match. */
export function normalizeName(name: string): string {
  return name
    .normalize("NFKD")
    .replaceAll(/\p{M}/gu, "")
    .toLowerCase()
    .replaceAll("&", "and")
    .replaceAll(/[^a-z0-9]/g, "");
}

export interface MatchResult {
  matched: { championId: number; sourceId: string }[];
  /** Source entries with no champion in the catalog. */
  unmatched: PrestigeListEntry[];
}

/**
 * Pairs the source's champions with the catalog by name. Names that more than one catalog champion
 * share are left unmatched rather than guessed.
 */
export function matchChampions(
  list: PrestigeListEntry[],
  catalog: CatalogEntry[],
  aliases: Record<string, string> = {},
): MatchResult {
  const byName = new Map<string, number[]>();
  for (const entry of catalog) {
    const key = normalizeName(entry.name);
    byName.set(key, [...(byName.get(key) ?? []), entry.id]);
  }
  const matched: MatchResult["matched"] = [];
  const unmatched: PrestigeListEntry[] = [];
  const taken = new Set<number>();
  for (const entry of list) {
    const key = normalizeName(aliases[entry.id] ?? entry.name);
    const ids = byName.get(key) ?? [];
    const [only] = ids;
    if (ids.length === 1 && only !== undefined && !taken.has(only)) {
      taken.add(only);
      matched.push({ championId: only, sourceId: entry.id });
    } else {
      unmatched.push(entry);
    }
  }
  return { matched, unmatched };
}
