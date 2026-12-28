import "server-only";

import {
  allianceMembers,
  champions,
  rosterEntries,
  seasonDefenders,
  gameTierSettings,
  seasons,
  wars,
  warNodeDeaths,
  warNodes,
  warPlayers,
  warTeamChampions,
} from "@mcoc/db/schema";
import { ATTACK_HOURS } from "@mcoc/game-data/calendar";
import type { WarNodeAbility } from "@mcoc/game-data/war";
import { and, asc, desc, eq, inArray, isNotNull, lt, sql } from "drizzle-orm";
import { cookies } from "next/headers";
import { alias } from "drizzle-orm/pg-core";

import { BATTLEGROUP_COOKIE, pickBattlegroup } from "@/features/alliance/default-battlegroup";
import { getAlliance } from "@/features/alliance/queries";
import { getAccess } from "@/features/auth/access";
import { nextWars, type NextWars } from "@/features/calendar/numbering";
import { ensureCalendar, getCalendarWars } from "@/features/calendar/sync";
import {
  getDefenseMembers,
  getDisabledPlayers,
  getMovedPlayers,
  getSeasonGlobals,
  getSeasonPeriod,
  getSeasons,
  nodeEffectsOf,
  type MovedPlayer,
  type SeasonGlobals,
} from "@/features/defense/queries";
import type { DefenseMember, SeasonView } from "@/features/defense/types";
import { championPortraitUrl } from "@/lib/assets";
import { db } from "@/lib/db";

import { getWarGroups } from "./players";
import { cleanCounters, inGroups, isWarClosed } from "./rules";
import type {
  ChampionLite,
  CleanCounter,
  NodeDeath,
  TierSettingsView,
  WarNodeView,
  WarTeams,
  WarView,
} from "./types";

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
  const rows = await db()
    .select({
      createdAt: wars.createdAt,
      id: wars.id,
      seasonId: wars.seasonId,
      number: wars.number,
      tier: wars.tier,
      opponent: wars.opponent,
      opponentTag: wars.opponentTag,
      bannedIds: wars.bannedIds,
      result: wars.result,
      reopened: sql<boolean>`${wars.reopenedAt} is not null`,
      matchmakingAt: wars.matchmakingAt,
      attackStartedAt: wars.attackStartedAt,
      attackEndsAt: wars.attackEndsAt,
      attackEndsConfirmed: wars.attackEndsConfirmed,
    })
    .from(wars)
    .where(eq(wars.seasonId, seasonId))
    .orderBy(desc(wars.number));
  // A war opened before its end was stored lasts 44 hours from when it was opened, as the reminders count.
  return rows.map(({ createdAt, ...war }) => ({
    ...war,
    attackEndsAt: war.attackEndsAt ?? new Date(createdAt.getTime() + ATTACK_HOURS * 3_600_000),
  }));
}

/** Settings of the three tiers of a period; a tier nobody edited has empty lists. */
export async function getPeriodTierSettings(periodId: number): Promise<TierSettingsView[]> {
  const rows = await db()
    .select()
    .from(gameTierSettings)
    .where(eq(gameTierSettings.periodId, periodId));
  return [1, 2, 3].map((tier) => {
    const row = rows.find((r) => r.tier === tier);
    return { tier, fixedBanIds: row?.fixedBanIds ?? [], immuneIds: row?.immuneIds ?? [] };
  });
}

export async function getTierSettings(seasonId: number): Promise<TierSettingsView[]> {
  const period = await getSeasonPeriod(seasonId);
  // No period has id 0: three empty tiers.
  return getPeriodTierSettings(period?.id ?? 0);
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
      id: warNodes.id,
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
  const deathRows = await db()
    .select({
      nodeId: warNodeDeaths.warNodeId,
      championId: warNodeDeaths.championId,
      deaths: warNodeDeaths.deaths,
    })
    .from(warNodeDeaths)
    .innerJoin(warNodes, eq(warNodes.id, warNodeDeaths.warNodeId))
    .where(and(eq(warNodes.warId, warId), eq(warNodes.battlegroup, battlegroup)));
  const deaths = new Map<number, NodeDeath[]>();
  for (const { nodeId, ...entry } of deathRows) {
    deaths.set(nodeId, [...(deaths.get(nodeId) ?? []), entry]);
  }
  return rows.map((row) => ({
    battlegroup,
    node: row.node,
    defender: row.defender ? toLite(row.defender) : undefined,
    attacker: row.attacker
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
    deaths: deaths.get(row.id) ?? [],
  }));
}

/** The champions added to the team of each member of a battlegroup in a war. */
export async function getWarTeams(warId: number, battlegroup: number): Promise<WarTeams> {
  const rows = await db()
    .select({ memberId: warTeamChampions.memberId, champion: liteColumns })
    .from(warTeamChampions)
    .innerJoin(champions, eq(champions.id, warTeamChampions.championId))
    .innerJoin(
      warPlayers,
      and(
        eq(warPlayers.warId, warTeamChampions.warId),
        eq(warPlayers.memberId, warTeamChampions.memberId),
      ),
    )
    .where(and(eq(warTeamChampions.warId, warId), eq(warPlayers.battlegroup, battlegroup)))
    .orderBy(asc(champions.name));
  const teams: Record<number, ChampionLite[]> = {};
  for (const row of rows) (teams[row.memberId] ??= []).push(toLite(row.champion));
  return teams;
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

/** The names of a season's globals, to tell whether two seasons were played with the same ones. */
const globalsKey = (globals: SeasonGlobals) =>
  `${globals.defense?.name ?? ""}|${globals.attack?.name ?? ""}`;

/**
 * Counters that did not die in the alliance's earlier wars with a result, for every node and
 * defender. A war without a result tells nothing: its missing deaths may not be recorded yet.
 */
export async function getCleanCounters(
  allianceId: number,
  warId: number,
  currentGlobals: SeasonGlobals,
): Promise<CleanCounter[]> {
  const [current] = await db()
    .select({ createdAt: wars.createdAt })
    .from(wars)
    .where(eq(wars.id, warId))
    .limit(1);
  if (!current) return [];
  const rows = await db()
    .select({
      warId: wars.id,
      seasonId: wars.seasonId,
      node: warNodes.node,
      defenderId: warNodes.defenderChampionId,
      championId: warNodes.attackerChampionId,
      diedChampionId: warNodeDeaths.championId,
    })
    .from(warNodes)
    .innerJoin(wars, eq(wars.id, warNodes.warId))
    .innerJoin(seasons, eq(seasons.id, wars.seasonId))
    .leftJoin(
      warNodeDeaths,
      and(
        eq(warNodeDeaths.warNodeId, warNodes.id),
        eq(warNodeDeaths.championId, warNodes.attackerChampionId),
      ),
    )
    .where(
      and(
        eq(seasons.allianceId, allianceId),
        isNotNull(wars.result),
        lt(wars.createdAt, current.createdAt),
        isNotNull(warNodes.defenderChampionId),
        isNotNull(warNodes.attackerChampionId),
      ),
    );
  const seasonIds = [...new Set(rows.map((row) => row.seasonId))];
  const keys = new Map(
    await Promise.all(
      seasonIds.map(async (id) => [id, globalsKey(await getSeasonGlobals(id))] as const),
    ),
  );
  const now = globalsKey(currentGlobals);
  return cleanCounters(
    rows.map((row) => ({
      warId: row.warId,
      node: row.node,
      defenderId: row.defenderId!,
      championId: row.championId!,
      died: row.diedChampionId !== null,
      currentGlobals: keys.get(row.seasonId) === now,
    })),
  );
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
      allianceTag: string;
      wars: WarView[];
      /** The war on screen; undefined before the first one is opened. */
      war: WarView | undefined;
      /** The war on screen can only be looked at. */
      closed: boolean;
      /** Matchmaking time of the war the calendar says is on in this season. */
      matchmakingAt: Date | undefined;
      /** The number of the next war, by hand and by itself. */
      next: NextWars;
      /** Changed battlegroup with the war in progress and still have to be placed on defense. */
      moved: MovedPlayer[];
      /** Will play in another battlegroup from the next war on. */
      moving: { name: string; from: number; to: number }[];
      battlegroup: number;
      /** The viewer's player in this alliance, if any. */
      memberId: number | null;
      nodes: WarNodeView[];
      cleanCounters: CleanCounter[];
      teams: WarTeams;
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
    await ensureCalendar(overview.alliance);
    const seasons = await getSeasons(overview.alliance.id);
    const season = seasons.find((s) => !s.closed) ?? seasons[0];
    if (!season) return { kind: "no-season" };
    const seasonWars = await getSeasonWars(season.id);
    const war = seasonWars.find((w) => w.id === requestedWar) ?? seasonWars[0];
    const memberId = (await getAccess())?.memberId ?? null;
    // A war keeps the battlegroups it was opened with.
    const groups = war ? await getWarGroups(war.id) : new Map<number, number>();
    const players = war ? overview.members.filter((m) => groups.has(m.id)) : overview.members;
    const placed = inGroups(players, groups);
    const latestGroups = war === seasonWars[0] ? groups : await getWarGroups(seasonWars[0]!.id);
    const battlegroup = pickBattlegroup({
      requested: requestedBattlegroup,
      remembered: (await cookies()).get(BATTLEGROUP_COOKIE)?.value,
      members: placed,
      memberId,
    });
    const [nodes, assigned, members, onDefense, globals, tierSettings, allChampions] =
      await Promise.all([
        war ? getWarNodeViews(war.id, battlegroup) : Promise.resolve([]),
        war ? getAssignedCounts(war.id) : Promise.resolve<[number, number, number]>([0, 0, 0]),
        getDefenseMembers(placed.filter((m) => m.battlegroup === battlegroup)),
        getDefenseChampionsByMember(season.id),
        getSeasonGlobals(season.id),
        getTierSettings(season.id),
        getAllChampions(),
      ]);
    const calendar = season.closed ? undefined : await getCalendarWars(season);
    const current = calendar?.current;
    const plays =
      season.kind === "season" ? overview.alliance.playsSeason : overview.alliance.playsOffSeason;
    const counters = war ? await getCleanCounters(overview.alliance.id, war.id, globals) : [];
    const teams = war ? await getWarTeams(war.id, battlegroup) : {};
    return {
      kind: "ready",
      season,
      seasons,
      allianceName: overview.alliance.name,
      allianceTag: overview.alliance.tag,
      wars: seasonWars,
      war,
      closed: war ? isWarClosed(war, seasonWars, season.closed) : season.closed,
      matchmakingAt: current?.opensAt,
      next: nextWars({
        lastNumber: seasonWars[0]?.number,
        current,
        currentOpened:
          current !== undefined &&
          seasonWars.some((w) => w.matchmakingAt?.getTime() === current.opensAt.getTime()),
        next: calendar?.next,
        followed: calendar?.followed ?? false,
        plays,
      }),
      moved: season.closed
        ? []
        : await getMovedPlayers(
            overview.alliance.id,
            season.id,
            inGroups(overview.members, latestGroups),
          ),
      moving: overview.members.flatMap((m) => {
        const from = latestGroups.get(m.id);
        return from === undefined || from === m.battlegroup
          ? []
          : [{ name: m.inGameName, from, to: m.battlegroup }];
      }),
      battlegroup,
      memberId,
      nodes,
      cleanCounters: counters,
      teams,
      assigned,
      members: [
        ...members,
        // Removed players who already had a part in this war stay visible in it.
        ...(await getDisabledPlayers([
          ...new Set([
            ...nodes.flatMap((n) => (n.attacker?.memberId ? [n.attacker.memberId] : [])),
            ...Object.keys(teams).map(Number),
          ]),
        ])),
      ],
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
