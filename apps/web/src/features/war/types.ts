import type { ChampionClass } from "@mcoc/db/schema";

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
  bannedIds: number[];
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
  deaths: number | null;
  bonusesLost: boolean;
}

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
