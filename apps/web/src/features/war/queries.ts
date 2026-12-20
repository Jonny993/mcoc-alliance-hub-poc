import "server-only";

import {
  allianceMembers,
  champions,
  rosterEntries,
  seasonDefenders,
  seasonTierSettings,
  wars,
  warNodes,
} from "@mcoc/db/schema";
import type { WarNodeAbility } from "@mcoc/game-data/war";
import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";

import { getAlliance } from "@/features/alliance/queries";
import {
  getDefenseMembers,
  getSeasonGlobals,
  getSeasons,
  nodeEffectsOf,
  type SeasonGlobals,
} from "@/features/defense/queries";
import type { DefenseMember, SeasonView } from "@/features/defense/types";
import { championPortraitUrl } from "@/lib/assets";
import { db } from "@/lib/db";

import type { ChampionLite, TierSettingsView, WarNodeView, WarView } from "./types";

const liteColumns = {
  id: champions.id,
  slug: champions.slug,
  name: champions.name,
  championClass: champions.championClass,
  imageUrl: champions.imageUrl,
  tags: champions.tags,
};

export function toLite(row: {
  id: number;
  slug: string;
  name: string;
  championClass: ChampionLite["championClass"];
  imageUrl: string | null;
  tags: string[];
}): ChampionLite {
  return {
    id: row.id,
    name: row.name,
    championClass: row.championClass,
    portraitUrl: championPortraitUrl(row.slug),
    imageUrl: row.imageUrl,
    tags: row.tags,
  };
}

/** Every champion, for the opposing-defender search and the ban lists. */
export async function getAllChampions(): Promise<ChampionLite[]> {
  const rows = await db().select(liteColumns).from(champions).orderBy(asc(champions.name));
  return rows.map(toLite);
}

export async function getSeasonWars(seasonId: number): Promise<WarView[]> {
  return db()
    .select({
      id: wars.id,
      seasonId: wars.seasonId,
      number: wars.number,
      tier: wars.tier,
      opponent: wars.opponent,
      bannedIds: wars.bannedIds,
    })
    .from(wars)
    .where(eq(wars.seasonId, seasonId))
    .orderBy(desc(wars.number));
}

/** Settings of the three tiers of a season; a tier nobody edited has empty lists. */
export async function getTierSettings(seasonId: number): Promise<TierSettingsView[]> {
  const rows = await db()
    .select()
    .from(seasonTierSettings)
    .where(eq(seasonTierSettings.seasonId, seasonId));
  return [1, 2, 3].map((tier) => {
    const row = rows.find((r) => r.tier === tier);
    return { tier, fixedBanIds: row?.fixedBanIds ?? [], immuneIds: row?.immuneIds ?? [] };
  });
}

/** Champions each member has on the season's defense (any battlegroup): they cannot attack. */
export async function getDefenseChampionsByMember(
  seasonId: number,
): Promise<Record<number, number[]>> {
  const rows = await db()
    .select({ memberId: seasonDefenders.memberId, championId: seasonDefenders.championId })
    .from(seasonDefenders)
    .where(eq(seasonDefenders.seasonId, seasonId));
  const result: Record<number, number[]> = {};
  for (const row of rows) (result[row.memberId] ??= []).push(row.championId);
  return result;
}

/** The nodes of one war and battlegroup that hold something. */
export async function getWarNodeViews(warId: number, battlegroup: number): Promise<WarNodeView[]> {
  const attackerChampion = alias(champions, "attacker_champion");
  const rows = await db()
    .select({
      node: warNodes.node,
      strategy: warNodes.strategy,
      videoUrl: warNodes.videoUrl,
      deaths: warNodes.deaths,
      bonusesLost: warNodes.bonusesLost,
      defender: {
        id: champions.id,
        slug: champions.slug,
        name: champions.name,
        championClass: champions.championClass,
        imageUrl: champions.imageUrl,
        tags: champions.tags,
      },
      memberId: allianceMembers.id,
      memberName: allianceMembers.inGameName,
      telegramName: allianceMembers.telegramName,
      attacker: {
        id: attackerChampion.id,
        slug: attackerChampion.slug,
        name: attackerChampion.name,
        championClass: attackerChampion.championClass,
        imageUrl: attackerChampion.imageUrl,
        tags: attackerChampion.tags,
      },
      stars: warNodes.attackerStars,
      rank: rosterEntries.rank,
      signature: rosterEntries.signature,
      ascension: rosterEntries.ascension,
    })
    .from(warNodes)
    .leftJoin(champions, eq(champions.id, warNodes.defenderChampionId))
    .leftJoin(allianceMembers, eq(allianceMembers.id, warNodes.attackerMemberId))
    .leftJoin(attackerChampion, eq(attackerChampion.id, warNodes.attackerChampionId))
    .leftJoin(
      rosterEntries,
      and(
        eq(rosterEntries.memberId, warNodes.attackerMemberId),
        eq(rosterEntries.championId, warNodes.attackerChampionId),
        eq(rosterEntries.stars, warNodes.attackerStars),
      ),
    )
    .where(and(eq(warNodes.warId, warId), eq(warNodes.battlegroup, battlegroup)))
    .orderBy(asc(warNodes.node));
  return rows.map((row) => ({
    battlegroup,
    node: row.node,
    defender: row.defender ? toLite(row.defender) : undefined,
    attacker:
      row.memberId !== null && row.memberName !== null && row.attacker && row.stars !== null
        ? {
            memberId: row.memberId,
            memberName: row.memberName,
            telegramName: row.telegramName,
            champion: toLite(row.attacker),
            stars: row.stars,
            rank: row.rank,
            signature: row.signature,
            ascension: row.ascension,
          }
        : undefined,
    strategy: row.strategy,
    videoUrl: row.videoUrl,
    deaths: row.deaths,
    bonusesLost: row.bonusesLost,
  }));
}

/** How many nodes of each battlegroup have an attacker, for the battlegroup tabs. */
export async function getAssignedCounts(warId: number): Promise<[number, number, number]> {
  const rows = await db()
    .select({ battlegroup: warNodes.battlegroup, attackerMemberId: warNodes.attackerMemberId })
    .from(warNodes)
    .where(eq(warNodes.warId, warId));
  const counts: [number, number, number] = [0, 0, 0];
  for (const row of rows) {
    if (row.attackerMemberId !== null) counts[row.battlegroup - 1]! += 1;
  }
  return counts;
}

/** The champions with these ids, for the ban chips. */
export async function getChampionsByIds(ids: readonly number[]): Promise<ChampionLite[]> {
  if (ids.length === 0) return [];
  const rows = await db()
    .select(liteColumns)
    .from(champions)
    .where(inArray(champions.id, [...ids]));
  return rows.map(toLite);
}

export type WarPageData =
  | { kind: "error" }
  | { kind: "no-alliance" }
  | { kind: "no-season" }
  | {
      kind: "ready";
      season: SeasonView;
      seasons: SeasonView[];
      allianceName: string;
      wars: WarView[];
      /** The war on screen; undefined before the first one is opened. */
      war: WarView | undefined;
      battlegroup: number;
      nodes: WarNodeView[];
      assigned: [number, number, number];
      members: DefenseMember[];
      onDefense: Record<number, number[]>;
      globals: SeasonGlobals;
      tierSettings: TierSettingsView[];
      champions: ChampionLite[];
      nodeEffects: Record<number, readonly WarNodeAbility[]>;
    };

/** Everything the war page shows, for the requested war and battlegroup. */
export async function loadWarPage(
  requestedWar: number | undefined,
  requestedBattlegroup: number | undefined,
): Promise<WarPageData> {
  try {
    const overview = await getAlliance();
    if (!overview) return { kind: "no-alliance" };
    const seasons = await getSeasons(overview.alliance.id);
    const season = seasons.find((s) => !s.closed) ?? seasons[0];
    if (!season) return { kind: "no-season" };
    const seasonWars = await getSeasonWars(season.id);
    const war = seasonWars.find((w) => w.id === requestedWar) ?? seasonWars[0];
    const battlegroup =
      requestedBattlegroup !== undefined && [1, 2, 3].includes(requestedBattlegroup)
        ? requestedBattlegroup
        : 1;
    const [nodes, assigned, members, onDefense, globals, tierSettings, allChampions] =
      await Promise.all([
        war ? getWarNodeViews(war.id, battlegroup) : Promise.resolve([]),
        war ? getAssignedCounts(war.id) : Promise.resolve<[number, number, number]>([0, 0, 0]),
        getDefenseMembers(overview.members.filter((m) => m.battlegroup === battlegroup)),
        getDefenseChampionsByMember(season.id),
        getSeasonGlobals(season.id),
        getTierSettings(season.id),
        getAllChampions(),
      ]);
    return {
      kind: "ready",
      season,
      seasons,
      allianceName: overview.alliance.name,
      wars: seasonWars,
      war,
      battlegroup,
      nodes,
      assigned,
      members,
      onDefense,
      globals,
      tierSettings,
      champions: allChampions,
      nodeEffects: nodeEffectsOf(war?.tier ?? season.currentTier),
    };
  } catch (error) {
    console.error("War plan unavailable", error);
    return { kind: "error" };
  }
}
