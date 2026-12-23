import type { ChampionClass } from "@mcoc/db/schema";

/** The order the game's class filter shows, left to right and top to bottom. */
export const classDisplayOrder: readonly ChampionClass[] = [
  "science",
  "skill",
  "mutant",
  "cosmic",
  "tech",
  "mystic",
];

/** Compare two classes by the game's order. */
export function compareClasses(a: ChampionClass, b: ChampionClass): number {
  return classDisplayOrder.indexOf(a) - classDisplayOrder.indexOf(b);
}
