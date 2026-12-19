import type { Candidate, ChampionClass } from "./types";

export interface NamedChampion {
  /** Anything that identifies the champion to the caller (slug or database id). */
  id: string;
  name: string;
  championClass?: ChampionClass | null;
}

/** Lower case, letters and digits only: the in-game name is printed in capitals and the OCR adds noise. */
export function normalizeName(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function editDistance(a: string, b: string): number {
  const previous = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let diagonal = previous[0]!;
    previous[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const above = previous[j]!;
      previous[j] = Math.min(
        previous[j]! + 1,
        previous[j - 1]! + 1,
        diagonal + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
      diagonal = above;
    }
  }
  return previous[b.length]!;
}

function similarity(a: string, b: string): number {
  if (a.length === 0 || b.length === 0) return 0;
  return 1 - editDistance(a, b) / Math.max(a.length, b.length);
}

/** "Spider-Man (Stealth Suit)" is printed on the card as "SPIDER-MAN" only. */
function withoutSuffix(name: string): string {
  return name.replace(/\s*\([^)]*\)\s*$/, "");
}

/**
 * Ranks the champions whose name looks like `text`, best first. Names that
 * share the same printed name (several Spider-Men) tie, and the class read from
 * the card's icon breaks the tie: a champion of another class is pushed down.
 */
export function matchChampionName(
  text: string,
  champions: NamedChampion[],
  options: { championClass?: ChampionClass | null; limit?: number } = {},
): Candidate[] {
  const read = normalizeName(text);
  if (read.length === 0) return [];
  const scored = champions.map((champion): Candidate => {
    const full = normalizeName(champion.name);
    const short = normalizeName(withoutSuffix(champion.name));
    let score = Math.max(similarity(read, full), similarity(read, short));
    if (
      options.championClass &&
      champion.championClass &&
      champion.championClass !== options.championClass
    ) {
      score *= 0.8;
    }
    return { id: champion.id, score };
  });
  return scored
    .filter((c) => c.score > 0.5)
    .sort((a, b) => b.score - a.score)
    .slice(0, options.limit ?? 5);
}
