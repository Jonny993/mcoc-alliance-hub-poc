import type { ChampionClass } from "@mcoc/db/schema";

/** One roster entry with what a card needs. Plain data: it is passed to client components. */
export interface RosterCardData {
  id: number;
  championId: number;
  name: string;
  championClass: ChampionClass;
  imageUrl: string | null;
  maxRarity: number | null;
  stars: number;
  rank: number;
  signature: number;
  ascension: number;
}

/** A champion that can be added to a roster. */
export interface ChampionOption {
  id: number;
  name: string;
  championClass: ChampionClass;
  imageUrl: string | null;
  maxRarity: number | null;
}
