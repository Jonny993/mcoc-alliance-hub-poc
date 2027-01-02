import { DEFENDERS_PER_MEMBER } from "@mcoc/db/schema";
import { ATTACK_HOURS } from "@mcoc/game-data/calendar";

import { ATTACK_START_DELAY_MINUTES } from "@/features/attack-check/rules";
import { exportName } from "@/features/defense/types";
import { pickableChampions } from "@/features/defense/rules";
import type { OwnedChampion } from "@/features/defense/types";

import type { ChampionLite, CleanCounter, NodeDeath, WarNodeView, WarTeams } from "./types";

/** The first 36 nodes are the nine vertical paths of four nodes each. */
export const PATH_NODE_COUNT = 36;
const PATH_COLUMNS = 9;

export const isPathNode = (node: number) => node >= 1 && node <= PATH_NODE_COUNT;
/** Path 1 to 9: nodes 1, 10, 19, 28 are path 1. */
export const pathColumn = (node: number) => ((node - 1) % PATH_COLUMNS) + 1;
/** Step row 1 to 4 on a path: 1-9 are the first row, 10-18 the second, and so on. */
export const pathRow = (node: number) => Math.floor((node - 1) / PATH_COLUMNS) + 1;
/** Islands: 37-39, 40-42 and 43-45. One node of each can be fought. */
export const islandOf = (node: number): number | undefined =>
  node >= 37 && node <= 45 ? Math.floor((node - 37) / 3) + 1 : undefined;
/** The diamonds climb vertically: 46-48 is one column, 47-49 the other. */
export const diamondColumnOf = (node: number): number | undefined =>
  node === 46 || node === 48 ? 1 : node === 47 || node === 49 ? 2 : undefined;

/**
 * The nodes of one player that break the movement rules (a player only moves up, never back or
 * sideways): two nodes on the same row of the paths, two nodes on the same island, or nodes of
 * both diamond columns.
 */
export function routeConflicts(nodes: readonly number[]): Set<number> {
  const conflicts = new Set<number>();
  const group = (key: (node: number) => string | undefined) => {
    const buckets = new Map<string, number[]>();
    for (const node of nodes) {
      const k = key(node);
      if (k === undefined) continue;
      buckets.set(k, [...(buckets.get(k) ?? []), node]);
    }
    return [...buckets.values()];
  };
  for (const same of [
    ...group((n) => (isPathNode(n) ? `row${pathRow(n)}` : undefined)),
    ...group((n) => {
      const island = islandOf(n);
      return island === undefined ? undefined : `island${island}`;
    }),
  ]) {
    if (same.length > 1) same.forEach((n) => conflicts.add(n));
  }
  const diamonds = nodes.filter((n) => diamondColumnOf(n) !== undefined);
  if (new Set(diamonds.map(diamondColumnOf)).size > 1) diamonds.forEach((n) => conflicts.add(n));
  return conflicts;
}

/** Backup: written when a player has no node in a sector of the paths. */
export const BACKUP_PATH = "BU";

/**
 * The path of a player's first node in each of the two sectors of the paths (rows 1-2, nodes 1-18,
 * and rows 3-4, nodes 19-36); undefined for a sector without a node.
 */
export function pathSectors(nodes: readonly number[]): [number | undefined, number | undefined] {
  const onPaths = nodes.filter(isPathNode).sort((a, b) => pathRow(a) - pathRow(b) || a - b);
  const sector = (rows: readonly number[]) => {
    const first = onPaths.find((n) => rows.includes(pathRow(n)));
    return first === undefined ? undefined : pathColumn(first);
  };
  return [sector([1, 2]), sector([3, 4])];
}

/**
 * Where a player goes: the path of their first node in the first and in the second sector, "1/7".
 * A sector without a node is "BU" (backup): "4/BU", "BU/5". Undefined with no path node at all.
 */
export function pathLabel(nodes: readonly number[]): string | undefined {
  const sectors = pathSectors(nodes);
  if (sectors.every((path) => path === undefined)) return undefined;
  return sectors.map((path) => path ?? BACKUP_PATH).join("/");
}

/** Champions a member brings to the war, one entry per champion. */
export function broughtChampionIds(
  nodes: readonly WarNodeView[],
  memberId: number,
  exceptNode?: number,
  teams: WarTeams = {},
): Set<number> {
  return new Set([
    ...nodes
      .filter((n) => n.attacker?.memberId === memberId && n.node !== exceptNode)
      .map((n) => n.attacker!.champion.id),
    ...(teams[memberId] ?? []).map((champion) => champion.id),
  ]);
}

/**
 * The champions a member can attack a node with: the highest rarity of each champion they own,
 * without those on their defense (hidden, not greyed), without banned ones unless immune, and,
 * once they bring as many different champions as the season allows, only those already brought.
 */
export function attackerOptions(input: {
  roster: readonly OwnedChampion[];
  onDefense: ReadonlySet<number>;
  banned: ReadonlySet<number>;
  immune: ReadonlySet<number>;
  brought: ReadonlySet<number>;
  limit: number;
  /** The champion already on the node being edited stays available. */
  keepChampionId?: number;
}): OwnedChampion[] {
  const hidden = new Set(input.onDefense);
  for (const id of input.banned) if (!input.immune.has(id)) hidden.add(id);
  return pickableChampions(input.roster, hidden).filter(
    (champion) =>
      input.brought.has(champion.championId) ||
      champion.championId === input.keepChampionId ||
      input.brought.size < input.limit,
  );
}

/** Champions nobody may attack with: banned for the war or fixed for the tier, minus the immune. */
export function bannedSet(
  fixed: readonly number[],
  war: readonly number[],
  immune: readonly number[],
): Set<number> {
  const result = new Set([...fixed, ...war]);
  for (const id of immune) result.delete(id);
  return result;
}

export interface PlayerPlan {
  memberId: number;
  name: string;
  telegramName: string | null;
  nodes: WarNodeView[];
  path: string | undefined;
  /** Steps (1 or 2) of the paths where the player has no node yet. */
  missingSteps: number[];
  champions: ChampionLite[];
  conflicts: Set<number>;
  /** More different champions than the season allows. */
  overLimit: boolean;
}

/** What each member of the battlegroup has been given, in node order. */
export function playerPlans(
  members: readonly { id: number; name: string; telegramName: string | null }[],
  nodes: readonly WarNodeView[],
  limit: number,
  teams: WarTeams = {},
): PlayerPlan[] {
  return members.map((member) => {
    const mine = nodes
      .filter((n) => n.attacker?.memberId === member.id)
      .sort((a, b) => a.node - b.node);
    const champions = new Map<number, ChampionLite>();
    for (const n of mine) champions.set(n.attacker!.champion.id, n.attacker!.champion);
    for (const champion of teams[member.id] ?? []) champions.set(champion.id, champion);
    return {
      memberId: member.id,
      name: member.name,
      telegramName: member.telegramName,
      nodes: mine,
      path: pathLabel(mine.map((n) => n.node)),
      missingSteps: pathSectors(mine.map((n) => n.node)).flatMap((path, index) =>
        path === undefined ? [index + 1] : [],
      ),
      champions: [...champions.values()],
      conflicts: routeConflicts(mine.map((n) => n.node)),
      overLimit: champions.size > limit,
    };
  });
}

/**
 * A war is closed once the next one is opened, unless an officer reopened it. All the wars of a
 * closed season are.
 */
export function isWarClosed(
  war: { number: number; reopened: boolean },
  seasonWars: readonly { number: number }[],
  seasonClosed: boolean,
): boolean {
  return seasonClosed || (!war.reopened && seasonWars.some((other) => other.number > war.number));
}

/** Whether a war's attack phase is over: from then on, a change of battlegroup shows. */
export function attackEnded(war: { attackEndsAt: Date | null }, now: Date = new Date()): boolean {
  return war.attackEndsAt !== null && war.attackEndsAt <= now;
}

/**
 * Whether the defense keeps the battlegroups recorded for the latest war: only in a season war
 * whose attack is still on. In an off season changes are frequent and the war does not count for
 * the rating, so the defense always follows today's battlegroups.
 */
export function groupsFrozen(
  war: { attackEndsAt: Date | null },
  seasonKind: "season" | "off_season",
  now: Date = new Date(),
): boolean {
  return seasonKind === "season" && !attackEnded(war, now);
}

/**
 * The members as they were placed in a war or season: in the battlegroup recorded for it, or their
 * current one when nothing was recorded.
 */
export function inGroups<T extends { id: number; battlegroup: number }>(
  members: readonly T[],
  groups: ReadonlyMap<number, number>,
): T[] {
  return members.map((member) => ({
    ...member,
    battlegroup: groups.get(member.id) ?? member.battlegroup,
  }));
}

/**
 * Who plays in another battlegroup than in the war before and does not have a whole defense there
 * yet.
 */
export function movedWithoutDefense<T extends { id: number }>(
  members: readonly T[],
  now: ReadonlyMap<number, number>,
  before: ReadonlyMap<number, number>,
  defenders: readonly { memberId: number; battlegroup: number }[],
): (T & { from: number; to: number })[] {
  return members.flatMap((member) => {
    const from = before.get(member.id);
    const to = now.get(member.id);
    if (from === undefined || to === undefined || from === to) return [];
    const placed = defenders.filter((d) => d.memberId === member.id && d.battlegroup === to).length;
    return placed < DEFENDERS_PER_MEMBER ? [{ ...member, from, to }] : [];
  });
}

/** Unsaved changes to the team of one player. */
export interface TeamDraft {
  /** Champions that join the team, without a node. */
  add: readonly ChampionLite[];
  /** Champions of the saved team that leave it. */
  remove: readonly number[];
  /** Nodes the player no longer fights on. */
  leave: readonly number[];
}

/** The nodes and teams as they would be once the draft is saved. */
export function withTeamDraft(
  nodes: readonly WarNodeView[],
  teams: WarTeams,
  memberId: number,
  draft: TeamDraft,
): { nodes: WarNodeView[]; teams: WarTeams } {
  return {
    nodes: nodes.map((n) =>
      n.attacker?.memberId === memberId && draft.leave.includes(n.node)
        ? { ...n, attacker: undefined }
        : n,
    ),
    teams: {
      ...teams,
      [memberId]: [
        ...(teams[memberId] ?? []).filter((champion) => !draft.remove.includes(champion.id)),
        ...draft.add,
      ],
    },
  };
}

/** Text for the alliance chat: what every player attacks, or one player's fights. */
export function chatMessage(input: {
  title: string;
  banned: readonly string[];
  plans: readonly PlayerPlan[];
}): string {
  const lines = [input.title];
  if (input.banned.length > 0) lines.push(`Banned: ${input.banned.join(", ")}`);
  for (const plan of input.plans) {
    if (plan.nodes.length === 0) continue;
    lines.push(
      "",
      `${exportName({ telegramName: plan.telegramName, memberName: plan.name })}${plan.path ? ` (path ${plan.path})` : ""}`,
    );
    for (const n of plan.nodes) {
      const attacker = n.attacker!;
      lines.push(
        `Node ${n.node}: ${attacker.champion.name}${attacker.stars === null ? "" : ` ${attacker.stars}★`}${n.defender ? ` vs ${n.defender.name}` : ""}`,
      );
    }
  }
  return lines.join("\n");
}

/** Nodes whose attacker is set, as a share of the 50 nodes. */
export function planProgress(nodes: readonly WarNodeView[]): { assigned: number; total: 50 } {
  return { assigned: nodes.filter((n) => n.attacker).length, total: 50 };
}

/** Attack bonuses of a node: each death loses one, whoever dies. */
export const BONUSES_PER_NODE = 3;

export const totalDeaths = (deaths: readonly NodeDeath[]) =>
  deaths.reduce((sum, entry) => sum + entry.deaths, 0);

export const bonusesLeft = (deaths: readonly NodeDeath[]) =>
  Math.max(0, BONUSES_PER_NODE - totalDeaths(deaths));

/** The deaths that cost a bonus: past the third one on a node, the others change nothing. */
export const countingDeaths = (nodes: readonly { deaths: readonly NodeDeath[] }[]) =>
  nodes.reduce((sum, node) => sum + Math.min(totalDeaths(node.deaths), BONUSES_PER_NODE), 0);

/** One counter planned in an earlier war with a result, on a node with a known defender. */
export interface PastFight {
  warId: number;
  node: number;
  defenderId: number;
  championId: number;
  died: boolean;
  currentGlobals: boolean;
}

/**
 * Counters that did not die, one per node, defender and champion. Those seen with the current
 * globals come first, then the ones that went clean in more wars.
 */
export function cleanCounters(fights: readonly PastFight[]): CleanCounter[] {
  const found = new Map<string, CleanCounter & { warIds: Set<number> }>();
  for (const fight of fights) {
    if (fight.died) continue;
    const { node, defenderId, championId } = fight;
    const key = `${node}:${defenderId}:${championId}`;
    const entry = found.get(key) ?? {
      node,
      defenderId,
      championId,
      wars: 0,
      currentGlobals: false,
      warIds: new Set<number>(),
    };
    entry.warIds.add(fight.warId);
    entry.wars = entry.warIds.size;
    entry.currentGlobals ||= fight.currentGlobals;
    found.set(key, entry);
  }
  return [...found.values()]
    .map(({ node, defenderId, championId, wars, currentGlobals }) => ({
      node,
      defenderId,
      championId,
      wars,
      currentGlobals,
    }))
    .sort((a, b) => Number(b.currentGlobals) - Number(a.currentGlobals) || b.wars - a.wars);
}

/** Owners of a champion, those who already bring it in this war first; the rest keep their order. */
export function teamFirst<T extends { member: { id: number } }>(
  owners: readonly T[],
  nodes: readonly WarNodeView[],
  championId: number,
  exceptNode?: number,
  teams: WarTeams = {},
): (T & { inTeam: boolean })[] {
  return owners
    .map((owner) => ({
      ...owner,
      inTeam: broughtChampionIds(nodes, owner.member.id, exceptNode, teams).has(championId),
    }))
    .sort((a, b) => Number(b.inTeam) - Number(a.inTeam));
}

/**
 * Whether a player can take a node on top of the fights they already have: not a second node on the
 * same row of the paths or on the same island, nor one of the other diamond column.
 */
export function canReach(nodes: readonly WarNodeView[], memberId: number, node: number): boolean {
  const others = nodes
    .filter((n) => n.attacker?.memberId === memberId && n.node !== node)
    .map((n) => n.node);
  return !routeConflicts([...others, node]).has(node);
}

/** The attack times of a war, from the time an officer reads as left in the game. */
export function timesFromRemaining(
  war: { attackStartedAt: Date | null },
  hours: number,
  minutes: number,
  now = new Date(),
): { attackStartedAt: Date; attackEndsAt: Date } {
  const attackEndsAt = new Date(now.getTime() + (hours * 60 + minutes) * 60_000);
  return {
    attackStartedAt:
      war.attackStartedAt ?? new Date(attackEndsAt.getTime() - ATTACK_HOURS * 3_600_000),
    attackEndsAt,
  };
}

/**
 * The time until an instant in whole hours and minutes, to the nearest minute so that the seconds
 * since it was typed do not change it; undefined once it has passed.
 */
export function remaining(end: Date, now: Date): { hours: number; minutes: number } | undefined {
  const ms = end.getTime() - now.getTime();
  if (ms <= 0) return undefined;
  const total = Math.max(1, Math.round(ms / 60_000));
  return { hours: Math.floor(total / 60), minutes: total % 60 };
}

/** "1d 6:38" until an instant, as the game counts down; undefined once it has passed. */
export function timeLeft(end: Date, now: Date): string | undefined {
  const left = remaining(end, now);
  if (!left) return undefined;
  const days = Math.floor(left.hours / 24);
  const clock = `${left.hours % 24}:${String(left.minutes).padStart(2, "0")}`;
  return days > 0 ? `${days}d ${clock}` : clock;
}

/** When the attack of a war starts: the stored time, else an hour after matchmaking. */
export function attackStartsAt(war: {
  attackStartedAt: Date | null;
  matchmakingAt: Date | null;
}): Date | null {
  if (war.attackStartedAt) return war.attackStartedAt;
  return war.matchmakingAt
    ? new Date(war.matchmakingAt.getTime() + ATTACK_START_DELAY_MINUTES * 60_000)
    : null;
}

/** The latest war whose attack is over, when nobody has recorded how it went. */
export function warAwaitingResult<
  T extends { number: number; result: unknown; attackEndsAt: Date | null },
>(wars: readonly T[], now: Date): T | undefined {
  const [latest] = wars
    .filter((war) => war.attackEndsAt !== null && war.attackEndsAt <= now)
    .sort((a, b) => b.number - a.number);
  return latest && !latest.result ? latest : undefined;
}
