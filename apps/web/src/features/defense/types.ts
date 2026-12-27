import type { ChampionClass } from "@mcoc/db/schema";

/** A defender on a node. Plain data: it is passed to client components. */
export interface DefenderView {
  battlegroup: number;
  node: number;
  memberId: number;
  memberName: string;
  /** Name in Telegram, if the member gave one: the exported images show it before the in-game name. */
  telegramName: string | null;
  championId: number;
  name: string;
  championClass: ChampionClass;
  portraitUrl: string;
  imageUrl: string | null;
  stars: number;
  /** From the member's roster entry; null if they no longer own it. */
  rank: number | null;
  signature: number | null;
  ascension: number | null;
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
  signature: number;
  ascension: number;
  tags: string[];
}

export interface DefenseMember {
  id: number;
  name: string;
  telegramName: string | null;
  battlegroup: number;
  /** Removed from the alliance: still shown where they already had a part, never chosen again. */
  disabled?: boolean;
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
  /** Different champions an attacker brings to a war this season. */
  attackersPerMember: number;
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

/** "R4 · Sig 200 · A2": what the picker and the panels show next to the stars. */
export function championStats(stats: {
  rank: number | null;
  signature: number | null;
  ascension: number | null;
}): string {
  return [
    stats.rank === null ? undefined : `R${stats.rank}`,
    stats.signature === null ? undefined : `Sig ${stats.signature}`,
    stats.ascension ? `A${stats.ascension}` : undefined,
  ]
    .filter(Boolean)
    .join(" · ");
}

export function seasonLabel(season: Pick<SeasonView, "number" | "kind">): string {
  return season.kind === "off_season"
    ? // Kabam names it after the season it leads to.
      `Pre-Season ${season.number + 1}`
    : `Season ${season.number}`;
}

/** How a player is named on the exported images: Telegram name first, in-game name as fallback. */
export function exportName(player: { telegramName: string | null; memberName: string }): string {
  return player.telegramName?.trim() || player.memberName;
}
