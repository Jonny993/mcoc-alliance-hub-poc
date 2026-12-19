import { DEFENDERS_PER_MEMBER, FIXED_BANS, MAX_EXTRA_BANS } from "@mcoc/db/schema";

import type { BanView, DefenderView, OwnedChampion } from "./types";

/**
 * The champions a member can be given on a node: the highest rarity of each champion they own
 * (the same champion at 7★ and 6★ shows once, as 7★), without those they already have on defense
 * elsewhere. `keepChampionId` is the champion currently on the node being edited: it stays.
 */
export function pickableChampions(
  roster: readonly OwnedChampion[],
  placedChampionIds: ReadonlySet<number>,
  keepChampionId?: number,
): OwnedChampion[] {
  const best = new Map<number, OwnedChampion>();
  for (const entry of roster) {
    const current = best.get(entry.championId);
    if (
      !current ||
      entry.stars > current.stars ||
      (entry.stars === current.stars && entry.rank > current.rank)
    ) {
      best.set(entry.championId, entry);
    }
  }
  return [...best.values()]
    .filter(
      (entry) => entry.championId === keepChampionId || !placedChampionIds.has(entry.championId),
    )
    .sort((a, b) => b.stars - a.stars || b.rank - a.rank || a.name.localeCompare(b.name, "en"));
}

/** Champions that appear on more than one node of the battlegroup. */
export function duplicateChampionIds(defenders: readonly DefenderView[]): Set<number> {
  const seen = new Set<number>();
  const duplicates = new Set<number>();
  for (const defender of defenders) {
    if (seen.has(defender.championId)) duplicates.add(defender.championId);
    seen.add(defender.championId);
  }
  return duplicates;
}

/** How many different champions the battlegroup defends with, out of its placed defenders. */
export function uniqueCount(defenders: readonly DefenderView[]): number {
  return new Set(defenders.map((defender) => defender.championId)).size;
}

/** Defenders each member has placed in the battlegroup. */
export function placedPerMember(defenders: readonly DefenderView[]): Map<number, number> {
  const counts = new Map<number, number>();
  for (const defender of defenders) {
    counts.set(defender.memberId, (counts.get(defender.memberId) ?? 0) + 1);
  }
  return counts;
}

/** Champions a member already has on defense, optionally ignoring one node (the one being edited). */
export function placedChampionIdsOf(
  defenders: readonly DefenderView[],
  memberId: number,
  exceptNode?: number,
): Set<number> {
  return new Set(
    defenders
      .filter((defender) => defender.memberId === memberId && defender.node !== exceptNode)
      .map((defender) => defender.championId),
  );
}

export function memberIsFull(placed: number, holdsNode: boolean): boolean {
  return !holdsNode && placed >= DEFENDERS_PER_MEMBER;
}

/** Whether another ban of that kind fits. Fixed bans and chosen bans have separate limits. */
export function banSlotsLeft(bans: readonly BanView[], fixed: boolean): number {
  const used = bans.filter((ban) => ban.fixed === fixed).length;
  return (fixed ? FIXED_BANS : MAX_EXTRA_BANS) - used;
}
