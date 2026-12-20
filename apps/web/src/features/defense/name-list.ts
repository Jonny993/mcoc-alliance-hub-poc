const fold = (value: string) =>
  value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

export interface NameListResult {
  /** Champions found, in the order of the list, without repeats. */
  ids: number[];
  /** Entries that matched nothing, or more than one champion. */
  unresolved: string[];
}

/**
 * Turns a pasted list ("Abomination, Hood, Colossus") into champions. An entry is the full name
 * (case and accents ignored); failing that, a part of a name that fits one champion only. So
 * "Colossus" is the champion called that, not "Colossus (Age of Apocalypse)".
 */
export function resolveNameList(
  entries: readonly string[],
  catalog: readonly { id: number; name: string }[],
): NameListResult {
  const folded = catalog.map((champion) => ({ id: champion.id, name: fold(champion.name) }));
  const ids: number[] = [];
  const unresolved: string[] = [];
  for (const raw of entries) {
    const entry = fold(raw);
    if (entry === "") continue;
    const exact = folded.filter((champion) => champion.name === entry);
    const partial = folded.filter((champion) => champion.name.includes(entry));
    const hit =
      exact.length === 1 ? exact : exact.length === 0 && partial.length === 1 ? partial : [];
    if (hit.length === 1) {
      if (!ids.includes(hit[0]!.id)) ids.push(hit[0]!.id);
    } else {
      unresolved.push(raw.trim());
    }
  }
  return { ids, unresolved };
}

/** Splits at commas and semicolons. */
export const splitNameList = (text: string) =>
  text
    .split(/[,;]/)
    .map((part) => part.trim())
    .filter((part) => part !== "");
