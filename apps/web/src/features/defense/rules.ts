import { DEFENDERS_PER_MEMBER } from "@mcoc/db/schema";

import type { DefenderView, GlobalView, OwnedChampion, SeasonView } from "./types";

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

/**
 * Whether the global applies to a champion: it is one of the champions picked for the global, or it
 * carries the global's tag.
 */
export function hasGlobal(
  champion: { championId: number; tags: readonly string[] },
  global: GlobalView | undefined,
): boolean {
  if (!global) return false;
  if (global.championIds.includes(champion.championId)) return true;
  const wanted = normalizeTag(global.tag);
  return wanted !== "" && champion.tags.some((tag) => normalizeTag(tag) === wanted);
}

/** Tags are compared without case, spaces, a leading "#" and punctuation: "#Genesis 2026" = "genesis2026". */
export function normalizeTag(tag: string): string {
  return tag.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
}

/** What the next season to start could be: the season after the last one, or its off season. */
export function nextSeasonSuggestions(
  latest: Pick<SeasonView, "number" | "kind"> | undefined,
): { kind: SeasonView["kind"]; number: number }[] {
  // The first one can be either: the alliance may begin its history in an off season.
  if (!latest) {
    return [
      { kind: "season", number: 1 },
      { kind: "off_season", number: 1 },
    ];
  }
  if (latest.kind === "off_season") return [{ kind: "season", number: latest.number + 1 }];
  return [
    { kind: "off_season", number: latest.number },
    { kind: "season", number: latest.number + 1 },
  ];
}

/** A defender as copied from another war or a saved defense. */
export interface DefenseCandidate {
  battlegroup: number;
  node: number;
  memberId: number;
  championId: number;
  stars: number;
}

export interface ImportPlan {
  accepted: DefenseCandidate[];
  /** Candidates that no longer fit (member moved or gone, champion not owned any more, over limits). */
  skipped: DefenseCandidate[];
}

/**
 * Decides which copied defenders are still valid today: the member is in that battlegroup, still
 * owns the champion at those stars, never has the same champion twice, and keeps at most five.
 * Candidates are taken in node order, so the lowest nodes win when a member has too many.
 */
export function planImport(
  candidates: readonly DefenseCandidate[],
  members: readonly { id: number; battlegroup: number }[],
  owns: (memberId: number, championId: number, stars: number) => boolean,
): ImportPlan {
  const group = new Map(members.map((member) => [member.id, member.battlegroup]));
  const perMember = new Map<number, Set<number>>();
  const accepted: DefenseCandidate[] = [];
  const skipped: DefenseCandidate[] = [];
  for (const candidate of [...candidates].sort(
    (a, b) => a.battlegroup - b.battlegroup || a.node - b.node,
  )) {
    const placed = perMember.get(candidate.memberId) ?? new Set<number>();
    const valid =
      group.get(candidate.memberId) === candidate.battlegroup &&
      owns(candidate.memberId, candidate.championId, candidate.stars) &&
      !placed.has(candidate.championId) &&
      placed.size < DEFENDERS_PER_MEMBER;
    if (valid) {
      placed.add(candidate.championId);
      perMember.set(candidate.memberId, placed);
      accepted.push(candidate);
    } else {
      skipped.push(candidate);
    }
  }
  return { accepted, skipped };
}
