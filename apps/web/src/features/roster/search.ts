import { searchByName } from "@mcoc/ui/lib/champion-match";

import type { ChampionOption } from "./types";

export const MAX_RESULTS = 8;

/** Champions that match the text typed (see `searchByName`), best matches first. */
export function searchChampions(
  champions: readonly ChampionOption[],
  query: string,
  limit = MAX_RESULTS,
): ChampionOption[] {
  return searchByName(champions, query, (champion) => champion.name, limit);
}
