import "server-only";

import {
  allianceMembers,
  champions,
  rosterEntries,
  warBans,
  warDefenders,
  wars,
} from "@mcoc/db/schema";
import type { War } from "@mcoc/db/schema";
import { asc, desc, eq, inArray } from "drizzle-orm";

import { getAlliance } from "@/features/alliance/queries";
import { getChampionOptions } from "@/features/roster/queries";
import type { ChampionOption } from "@/features/roster/types";
import { championPortraitUrl } from "@/lib/assets";
import { db } from "@/lib/db";

import type { BanView, DefenderView, DefenseMember } from "./types";

/** Wars of an alliance, newest first. */
export async function getWars(allianceId: number): Promise<War[]> {
  return db().select().from(wars).where(eq(wars.allianceId, allianceId)).orderBy(desc(wars.id));
}

export interface WarDefense {
  defenders: DefenderView[];
  bans: BanView[];
}

/** Everything placed in a war: defenders of all three battlegroups, and the bans. */
export async function getWarDefense(warId: number): Promise<WarDefense> {
  const [defenderRows, banRows] = await Promise.all([
    db()
      .select({
        battlegroup: warDefenders.battlegroup,
        node: warDefenders.node,
        memberId: warDefenders.memberId,
        memberName: allianceMembers.inGameName,
        championId: champions.id,
        slug: champions.slug,
        name: champions.name,
        championClass: champions.championClass,
        imageUrl: champions.imageUrl,
        stars: warDefenders.stars,
      })
      .from(warDefenders)
      .innerJoin(allianceMembers, eq(allianceMembers.id, warDefenders.memberId))
      .innerJoin(champions, eq(champions.id, warDefenders.championId))
      .where(eq(warDefenders.warId, warId))
      .orderBy(asc(warDefenders.node)),
    db()
      .select({
        championId: champions.id,
        slug: champions.slug,
        name: champions.name,
        championClass: champions.championClass,
        imageUrl: champions.imageUrl,
        fixed: warBans.fixed,
      })
      .from(warBans)
      .innerJoin(champions, eq(champions.id, warBans.championId))
      .where(eq(warBans.warId, warId))
      .orderBy(asc(warBans.id)),
  ]);
  return {
    defenders: defenderRows.map(({ slug, ...row }) => ({
      ...row,
      portraitUrl: championPortraitUrl(slug),
    })),
    bans: banRows.map(({ slug, ...row }) => ({ ...row, portraitUrl: championPortraitUrl(slug) })),
  };
}

/** The members of one battlegroup with their rosters, ready for the picker. */
export async function getDefenseMembers(
  members: readonly { id: number; inGameName: string; battlegroup: number }[],
): Promise<DefenseMember[]> {
  if (members.length === 0) return [];
  const rows = await db()
    .select({
      memberId: rosterEntries.memberId,
      championId: champions.id,
      slug: champions.slug,
      name: champions.name,
      championClass: champions.championClass,
      imageUrl: champions.imageUrl,
      stars: rosterEntries.stars,
      rank: rosterEntries.rank,
    })
    .from(rosterEntries)
    .innerJoin(champions, eq(champions.id, rosterEntries.championId))
    .where(
      inArray(
        rosterEntries.memberId,
        members.map((member) => member.id),
      ),
    );
  return members.map((member) => ({
    id: member.id,
    name: member.inGameName,
    battlegroup: member.battlegroup,
    roster: rows
      .filter((row) => row.memberId === member.id)
      .map(({ memberId: _memberId, slug, ...row }) => ({
        ...row,
        portraitUrl: championPortraitUrl(slug),
      })),
  }));
}

export type DefensePageData =
  | { kind: "error" }
  | { kind: "no-alliance" }
  | { kind: "no-war"; defaultTier: number }
  | {
      kind: "ready";
      wars: War[];
      war: War;
      battlegroup: number;
      defaultTier: number;
      defenders: DefenderView[];
      bans: BanView[];
      members: DefenseMember[];
      champions: ChampionOption[];
    };

/** Everything the defense page shows, for the requested war and battlegroup (defaults: latest, 1). */
export async function loadDefensePage(
  requestedWar: number | undefined,
  requestedBattlegroup: number | undefined,
): Promise<DefensePageData> {
  try {
    const overview = await getAlliance();
    if (!overview) return { kind: "no-alliance" };
    const wars = await getWars(overview.alliance.id);
    // The tier of the previous war is the likeliest for the next one.
    const defaultTier = wars[0]?.tier ?? 1;
    const war = wars.find((w) => w.id === requestedWar) ?? wars[0];
    if (!war) return { kind: "no-war", defaultTier };
    const battlegroup =
      requestedBattlegroup !== undefined && [1, 2, 3].includes(requestedBattlegroup)
        ? requestedBattlegroup
        : 1;
    const [{ defenders, bans }, champions, members] = await Promise.all([
      getWarDefense(war.id),
      getChampionOptions(),
      getDefenseMembers(overview.members.filter((member) => member.battlegroup === battlegroup)),
    ]);
    return {
      kind: "ready",
      wars,
      war,
      battlegroup,
      defaultTier,
      defenders,
      bans,
      members,
      champions,
    };
  } catch (error) {
    console.error("Defense unavailable", error);
    return { kind: "error" };
  }
}
