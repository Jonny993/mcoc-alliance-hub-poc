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
  /** Champion tags, to match the season's global. */
  tags: string[];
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
  tags: string[];
}

export interface DefenseMember {
  id: number;
  name: string;
  battlegroup: number;
  /** Everything the member owns, one entry per champion and star level. */
  roster: OwnedChampion[];
}

/** A season as the pages need it. */
export interface SeasonView {
  id: number;
  number: number;
  kind: "season" | "off_season";
  startsOn: string | null;
  endsOn: string | null;
  plannedWars: number;
  currentTier: number;
  closed: boolean;
}

/** The buff set of a season for one side. */
export interface GlobalView {
  name: string;
  tag: string;
  /** Champions picked by hand; they get the global whatever their tags say. */
  championIds: number[];
  lines: string[];
}

export function seasonLabel(season: Pick<SeasonView, "number" | "kind">): string {
  return season.kind === "off_season"
    ? `Off season after ${season.number}`
    : `Season ${season.number}`;
}
