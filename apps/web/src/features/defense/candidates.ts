import "server-only";

import { allianceMembers, rosterEntries, seasonDefenders } from "@mcoc/db/schema";
import { and, eq, inArray, isNull } from "drizzle-orm";

import { inGroups } from "@/features/war/rules";
import { db } from "@/lib/db";

import { planImport, type DefenseCandidate } from "./rules";

export const candidateColumns = {
  battlegroup: seasonDefenders.battlegroup,
  node: seasonDefenders.node,
  memberId: seasonDefenders.memberId,
  championId: seasonDefenders.championId,
  stars: seasonDefenders.stars,
};

/** Which of the given candidates still fit today, using the members and rosters as they are now. */
export async function validCandidates(
  allianceId: number,
  candidates: readonly DefenseCandidate[],
  /** Battlegroups of the war in progress, when the target season has one. */
  groups: ReadonlyMap<number, number> = new Map(),
) {
  if (candidates.length === 0) return planImport([], [], () => false);
  const memberIds = [...new Set(candidates.map((row) => row.memberId))];
  const [members, owned] = await Promise.all([
    db()
      .select({ id: allianceMembers.id, battlegroup: allianceMembers.battlegroup })
      .from(allianceMembers)
      .where(
        and(
          inArray(allianceMembers.id, memberIds),
          eq(allianceMembers.allianceId, allianceId),
          isNull(allianceMembers.disabledAt),
        ),
      ),
    db()
      .select({
        memberId: rosterEntries.memberId,
        championId: rosterEntries.championId,
        stars: rosterEntries.stars,
      })
      .from(rosterEntries)
      .where(inArray(rosterEntries.memberId, memberIds)),
  ]);
  const keys = new Set(owned.map((e) => `${e.memberId}:${e.championId}:${e.stars}`));
  return planImport(candidates, inGroups(members, groups), (m, c, s) => keys.has(`${m}:${c}:${s}`));
}
