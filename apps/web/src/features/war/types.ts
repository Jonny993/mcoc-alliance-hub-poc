import type { ChampionClass, WarResult } from "@mcoc/db/schema";

import type { SeasonView } from "@/features/defense/types";

/** A champion as the war pages need to draw and search it. */
export interface ChampionLite {
  id: number;
  name: string;
  championClass: ChampionClass;
  portraitUrl: string;
  imageUrl: string | null;
  tags: string[];
}

export interface WarView {
  id: number;
  seasonId: number;
  number: number;
  tier: number;
  opponent: string;
  opponentTag: string;
  bannedIds: number[];
  result: WarResult | null;
  /** An officer opened it again after the next war had closed it. */
  reopened: boolean;
  matchmakingAt: Date | null;
  attackStartedAt: Date | null;
  attackEndsAt: Date | null;
  attackEndsConfirmed: boolean;
}

/** What a tier fixes for the season: champions banned in every war of the tier, and those immune. */
export interface TierSettingsView {
  tier: number;
  fixedBanIds: number[];
  immuneIds: number[];
}

/** One node of one battlegroup in a war. Plain data: it is passed to client components. */
export interface WarNodeView {
  battlegroup: number;
  node: number;
  defender: ChampionLite | undefined;
  attacker:
    | {
        /** Null while the counter is planned but nobody is chosen to bring it yet. */
        memberId: number | null;
        memberName: string | null;
        telegramName: string | null;
        champion: ChampionLite;
        stars: number | null;
        /** From the member's roster entry; null if they no longer own it. */
        rank: number | null;
        signature: number | null;
        ascension: number | null;
      }
    | undefined;
  strategy: string;
  videoUrl: string;
  /** Deaths of our champions on this node; empty when nobody died. */
  deaths: NodeDeath[];
}

/** Champions each member brings without needing a node: member id to champions. */
export type WarTeams = Readonly<Record<number, readonly ChampionLite[]>>;

export interface NodeDeath {
  championId: number;
  deaths: number;
}

/** A champion that did not die against this defender on this node in earlier wars. */
export interface CleanCounter {
  node: number;
  defenderId: number;
  championId: number;
  /** Earlier wars in which it went without dying. */
  wars: number;
  /** At least one of those wars was played with the season's current globals. */
  currentGlobals: boolean;
}

export const warResultLabels: Record<WarResult, string> = {
  won: "Won",
  lost: "Lost",
  drawn: "Drawn",
};

/** "Prep 2" in an off season, "War 2" in a season. */
export function warLabel(
  season: Pick<SeasonView, "kind">,
  war: Pick<WarView, "number">,
  withOpponent = false,
  opponent = "",
): string {
  const base = `${season.kind === "off_season" ? "Prep" : "War"} ${war.number}`;
  return withOpponent && opponent.trim() !== "" ? `${base} · ${opponent.trim()}` : base;
}

/** "ZA VS Rivals, Tier 2, BG1 Attack", the title of the exported images. */
export function exportTitle(war: {
  allianceName: string;
  opponent: string;
  tier: number;
  battlegroup: number;
}): string {
  const opponent = war.opponent.trim();
  const sides = opponent === "" ? war.allianceName : `${war.allianceName} VS ${opponent}`;
  return `${sides}, Tier ${war.tier}, BG${war.battlegroup} Attack`;
}

/** The opposing alliance as written in the game, "[TAG] Name"; empty when neither is known. */
export function opponentName(tag: string, name: string): string {
  const parts = [tag.trim() && `[${tag.trim()}]`, name.trim()];
  return parts.filter(Boolean).join(" ");
}
