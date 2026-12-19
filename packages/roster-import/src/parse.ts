import type { ChampionClass } from "./types";

export interface RankLine {
  rank: number | null;
  signature: number | null;
}

/**
 * Reads "Rank 5 Sig. 200". Only the digits are trusted: the OCR may garble the
 * words around them, but the first number is always the rank and the last the
 * signature level (a stray digit may sneak in where the OCR took the S of "Sig" for a 5).
 */
export function parseRankLine(text: string): RankLine {
  const groups = text.match(/\d+/g) ?? [];
  const rank = groups[0] !== undefined && groups[0].length === 1 ? Number(groups[0]) : null;
  const sig = groups.length > 1 ? Number(groups[groups.length - 1]) : null;
  return {
    rank: rank !== null && rank >= 1 && rank <= 6 ? rank : null,
    signature: sig !== null && sig <= 200 ? sig : null,
  };
}

/** Hue (degrees) at the middle of each class colour in the class icon. */
const CLASS_HUES: [ChampionClass, number][] = [
  ["skill", 0],
  ["mutant", 42],
  ["science", 125],
  ["cosmic", 185],
  ["tech", 215],
  ["mystic", 290],
];

export function classFromHue(hue: number): ChampionClass {
  let best: ChampionClass = "skill";
  let bestDistance = 360;
  for (const [name, h] of CLASS_HUES) {
    const d = Math.min(Math.abs(hue - h), 360 - Math.abs(hue - h));
    if (d < bestDistance) {
      bestDistance = d;
      best = name;
    }
  }
  return best;
}
