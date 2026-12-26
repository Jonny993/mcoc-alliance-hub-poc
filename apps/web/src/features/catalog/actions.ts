"use server";

import { getChampionBuild, type ChampionBuild } from "./queries";

/** Stat focus and recommended relics of a champion: public catalog data, read when a panel needs it. */
export async function loadChampionBuild(championId: number): Promise<ChampionBuild> {
  return getChampionBuild(Number.isInteger(championId) ? championId : 0);
}
