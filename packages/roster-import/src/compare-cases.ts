/** How the cards read from one picture differ from those that were saved as right. */
export interface CardResult {
  champion: string;
  stars: number;
  rank: number | null;
  signature: number | null;
  ascension: number | null;
}

export interface Differences {
  /** Lost or changed cards and values: an old case broke. */
  worse: string[];
  /** Values that are now read and were not before. */
  better: string[];
}

const FIELDS = [
  ["R", "rank"],
  ["S", "signature"],
  ["A", "ascension"],
] as const;

const value = (n: number | null) => (n === null ? "?" : String(n));
const name = (card: CardResult) => `${card.champion} ${card.stars}*`;
export const describe = (card: CardResult) =>
  `${name(card)} ${FIELDS.map(([letter, field]) => letter + value(card[field])).join(" ")}`;
const same = (a: CardResult, b: CardResult) => describe(a) === describe(b);

/** The order of the cards does not matter: they are paired by champion and rarity. */
export function compareCards(expected: CardResult[], actual: CardResult[]): Differences {
  const left = [...actual];
  const unmatched = expected.filter((card) => {
    const found = left.findIndex((other) => same(card, other));
    if (found >= 0) left.splice(found, 1);
    return found < 0;
  });
  const worse: string[] = [];
  const better: string[] = [];
  for (const before of unmatched) {
    const found = left.findIndex((other) => name(other) === name(before));
    if (found < 0) {
      worse.push(`lost: ${describe(before)}`);
      continue;
    }
    const [after] = left.splice(found, 1) as [CardResult];
    const changed = FIELDS.filter(([, field]) => before[field] !== after[field]);
    const onlyGains = changed.every(([, field]) => before[field] === null);
    const text = changed
      .map(
        ([letter, field]) => `${letter}${value(before[field])} -> ${letter}${value(after[field])}`,
      )
      .join(", ");
    (onlyGains ? better : worse).push(`${name(before)}: ${text}`);
  }
  worse.push(...left.map((card) => `not expected: ${describe(card)}`));
  return { worse, better };
}
