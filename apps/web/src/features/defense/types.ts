import type { ChampionClass } from "@mcoc/db/schema";

/** A defender on a node. Plain data: it is passed to client components. */
export interface DefenderView {
  battlegroup: number;
  node: number;
  memberId: number;
  memberName: string;
  championId: number;
  name: string;
  championClass: ChampionClass;
  portraitUrl: string;
  imageUrl: string | null;
  stars: number;
}

/** What the picker needs about one champion a member owns. */
export interface OwnedChampion {
  championId: number;
  name: string;
  championClass: ChampionClass;
  portraitUrl: string;
  imageUrl: string | null;
  stars: number;
  rank: number;
}

export interface DefenseMember {
  id: number;
  name: string;
  battlegroup: number;
  /** Everything the member owns, one entry per champion and star level. */
  roster: OwnedChampion[];
}

export interface BanView {
  championId: number;
  name: string;
  championClass: ChampionClass;
  portraitUrl: string;
  imageUrl: string | null;
  fixed: boolean;
}
