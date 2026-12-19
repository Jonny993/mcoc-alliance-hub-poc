import "server-only";

import {
  allianceMembers,
  champions,
  rosterEntries,
  savedDefenseNodes,
  savedDefenses,
  warBans,
  warDefenders,
  wars,
} from "@mcoc/db/schema";
import type { War } from "@mcoc/db/schema";
import { asc, count, desc, eq, inArray } from "drizzle-orm";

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

/** A defense that can be copied into the open war: another war, or a saved defense. */
export interface ImportSource {
  /** `war:<id>` or `saved:<id>`. */
  value: string;
  kind: "war" | "saved";
  id: number;
  label: string;
  /** Defenders per battlegroup, index 0 is BG1. */
  counts: [number, number, number];
}

async function countsByGroup(
  rows: { id: number; battlegroup: number; total: number }[],
): Promise<Map<number, [number, number, number]>> {
  const result = new Map<number, [number, number, number]>();
  for (const row of rows) {
    const counts = result.get(row.id) ?? [0, 0, 0];
    counts[row.battlegroup - 1] = row.total;
    result.set(row.id, counts);
  }
  return result;
}

/** Other wars (newest first, so the previous season comes first) and the saved defenses. */
export async function getImportSources(
  allianceId: number,
  wars: readonly War[],
  currentWarId: number,
): Promise<ImportSource[]> {
  const [saved, warRows, savedRows] = await Promise.all([
    db()
      .select()
      .from(savedDefenses)
      .where(eq(savedDefenses.allianceId, allianceId))
      .orderBy(desc(savedDefenses.id)),
    wars.length === 0
      ? []
      : db()
          .select({ id: warDefenders.warId, battlegroup: warDefenders.battlegroup, total: count() })
          .from(warDefenders)
          .where(
            inArray(
              warDefenders.warId,
              wars.map((w) => w.id),
            ),
          )
          .groupBy(warDefenders.warId, warDefenders.battlegroup),
    db()
      .select({
        id: savedDefenseNodes.savedDefenseId,
        battlegroup: savedDefenseNodes.battlegroup,
        total: count(),
      })
      .from(savedDefenseNodes)
      .innerJoin(savedDefenses, eq(savedDefenses.id, savedDefenseNodes.savedDefenseId))
      .where(eq(savedDefenses.allianceId, allianceId))
      .groupBy(savedDefenseNodes.savedDefenseId, savedDefenseNodes.battlegroup),
  ]);
  const warCounts = await countsByGroup(warRows);
  const savedCounts = await countsByGroup(savedRows);
  return [
    ...wars
      .filter((w) => w.id !== currentWarId)
      .map((w) => ({
        value: `war:${w.id}`,
        kind: "war" as const,
        id: w.id,
        label: `${w.name ?? `War ${w.id}`} · tier ${w.tier}`,
        counts: warCounts.get(w.id) ?? ([0, 0, 0] as [number, number, number]),
      })),
    ...saved.map((s) => ({
      value: `saved:${s.id}`,
      kind: "saved" as const,
      id: s.id,
      label: s.name,
      counts: savedCounts.get(s.id) ?? ([0, 0, 0] as [number, number, number]),
    })),
  ];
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
      sources: ImportSource[];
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
    const [{ defenders, bans }, champions, members, sources] = await Promise.all([
      getWarDefense(war.id),
      getChampionOptions(),
      getDefenseMembers(overview.members.filter((member) => member.battlegroup === battlegroup)),
      getImportSources(overview.alliance.id, wars, war.id),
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
      sources,
    };
  } catch (error) {
    console.error("Defense unavailable", error);
    return { kind: "error" };
  }
}
