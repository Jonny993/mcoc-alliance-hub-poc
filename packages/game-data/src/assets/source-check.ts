/** Where a champion portrait came from last time it was saved (see `assets:backup`). */
export interface RecordedSource {
  name: string;
  source: string | null;
}

/**
 * Champions whose wiki portrait changed since the last backup, or that were saved from another
 * source (for example mcoc.gg, when the wiki had no image). Their files must be downloaded again.
 * Champions with no recorded source are not returned: they are reported separately.
 */
export function staleChampions(
  champions: readonly { name: string; slug: string; imageUrl: string | null }[],
  recorded: readonly RecordedSource[],
): string[] {
  const previous = new Map(recorded.map((entry) => [entry.name, entry.source]));
  return champions
    .filter((champion) => previous.has(champion.name))
    .filter(
      (champion) => champion.imageUrl !== null && previous.get(champion.name) !== champion.imageUrl,
    )
    .map((champion) => champion.slug);
}

/** Champions in the catalog that have no recorded source yet: nothing to compare against. */
export function unrecordedChampions(
  champions: readonly { name: string }[],
  recorded: readonly RecordedSource[],
): string[] {
  const known = new Set(recorded.map((entry) => entry.name));
  return champions.filter((champion) => !known.has(champion.name)).map((champion) => champion.name);
}
