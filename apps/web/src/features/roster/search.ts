import type { ChampionOption } from "./types";

export const MAX_RESULTS = 8;

function normalize(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

/** Champions whose name contains every word typed, starting-with matches first. */
export function searchChampions(
  champions: readonly ChampionOption[],
  query: string,
  limit = MAX_RESULTS,
): ChampionOption[] {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const matches = champions.filter((champion) => {
    const name = normalize(champion.name);
    return words.every((word) => name.includes(word));
  });
  const first = words[0]!;
  matches.sort(
    (a, b) =>
      Number(!normalize(a.name).startsWith(first)) - Number(!normalize(b.name).startsWith(first)),
  );
  return matches.slice(0, limit);
}
