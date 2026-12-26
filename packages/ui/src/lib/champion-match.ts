/** Lower case, no accents, no punctuation, no spaces: "M.O.D.O.K." and "Spider-Woman" become "modok" and "spiderwoman". */
export function compactName(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "");
}

/** Lower case words, without accents and punctuation. */
function nameWords(text: string): string[] {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
}

/**
 * How well `name` fits `query`, or -1 when it does not. 0 = the name starts with the text, 1 = a
 * word of the name does, 2 = the text is somewhere inside. Punctuation, spaces, accents and case
 * are ignored, so "modok" finds M.O.D.O.K. and "spiderwoman" finds Spider-Woman. Several words
 * match in any order ("strange doc" finds Doctor Strange).
 */
export function matchRank(name: string, query: string): number {
  const wanted = compactName(query);
  if (wanted === "") return -1;
  const compact = compactName(name);
  if (compact.includes(wanted)) {
    if (compact.startsWith(wanted)) return 0;
    const atWordStart = nameWords(name).some((_, index, words) =>
      compactName(words.slice(index).join("")).startsWith(wanted),
    );
    return atWordStart ? 1 : 2;
  }
  // Words separated by spaces fit in any order; "m.o.d" is one word with dots, not three.
  const typed = query.trim().split(/\s+/).map(compactName).filter(Boolean);
  if (typed.length > 1 && typed.every((word) => compact.includes(word))) return 2;
  return -1;
}

/** True when `name` matches `query` (see `matchRank`). */
export function matchesName(name: string, query: string): boolean {
  return matchRank(name, query) >= 0;
}

/**
 * The items whose name matches the query, best first: names that start with the text, then words
 * that do, then the rest, each group in the order of `items`. One function for every champion search.
 */
export function searchByName<T>(
  items: readonly T[],
  query: string,
  nameOf: (item: T) => string,
  limit = Infinity,
): T[] {
  const ranked: { item: T; rank: number }[] = [];
  for (const item of items) {
    const name = nameOf(item);
    const rank = matchRank(name, query);
    if (rank >= 0) ranked.push({ item, rank });
  }
  ranked.sort((a, b) => a.rank - b.rank);
  return ranked.slice(0, limit).map((entry) => entry.item);
}
