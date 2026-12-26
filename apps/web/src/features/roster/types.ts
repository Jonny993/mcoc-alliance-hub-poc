import type { ChampionClass } from "@mcoc/db/schema";

/** One roster entry with what a card needs. Plain data: it is passed to client components. */
export interface RosterCardData {
  id: number;
  championId: number;
  name: string;
  championClass: ChampionClass;
  /** Our own copy of the portrait; the wiki image (`imageUrl`) is the fallback. */
  portraitUrl: string;
  imageUrl: string | null;
  maxRarity: number | null;
  stars: number;
  rank: number;
  signature: number;
  ascension: number;
  /** Guessed by an import, not read or typed: still to verify. */
  rankEstimated: boolean;
  signatureEstimated: boolean;
  /** Prestige of this rarity, rank, signature and ascension; null when there is no data for it. */
  prestige: number | null;
}

/** A champion that can be added to a roster. */
export interface ChampionOption {
  id: number;
  name: string;
  championClass: ChampionClass;
  /** Our own copy of the portrait; the wiki image (`imageUrl`) is the fallback. */
  portraitUrl: string;
  imageUrl: string | null;
  maxRarity: number | null;
}

/** What the add dialog knows about an entry the member already has. */
export type OwnedEntry = Pick<
  RosterCardData,
  "championId" | "stars" | "rank" | "signature" | "ascension"
>;
