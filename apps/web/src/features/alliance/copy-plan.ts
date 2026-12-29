import {
  MAX_ALLIANCE_MEMBERS,
  MAX_PLAYERS_PER_ACCOUNT,
  MEMBERS_PER_BATTLEGROUP,
} from "@mcoc/db/schema";

/*
 * The rules of copying players into another alliance, as plain functions: the dialog shows their
 * result before anything happens, and the server checks the same rules again in the statement.
 */

export interface CopySource {
  id: number;
  inGameName: string;
  userId: string | null;
  battlegroup: number;
}

/** A player of the destination, active or removed. */
export interface CopyTarget {
  id: number;
  inGameName: string;
  userId: string | null;
  battlegroup: number;
  disabled: boolean;
}

export type CopyVerdict =
  | { kind: "new" }
  /** The same account, or the same name with no account, was removed from the destination: that player comes back with the roster. */
  | { kind: "reactivate"; targetId: number }
  | { kind: "skip"; reason: string };

/** What happens to one player, or why they are left out. */
export function classifyCopy(source: CopySource, targets: readonly CopyTarget[]): CopyVerdict {
  const name = source.inGameName.toLowerCase();
  // An account can play several players there: the player is the one with the same name, or, when
  // the account has only one removed player there, that one (a player who changed their name).
  const ofAccount = source.userId === null ? [] : targets.filter((t) => t.userId === source.userId);
  const sameAccount =
    ofAccount.find((t) => t.inGameName.toLowerCase() === name) ??
    (ofAccount.length === 1 && ofAccount[0]!.disabled ? ofAccount[0] : undefined);
  if (sameAccount) {
    return sameAccount.disabled
      ? { kind: "reactivate", targetId: sameAccount.id }
      : { kind: "skip", reason: "Already in this alliance" };
  }
  const sameNameRemoved = targets.find(
    (t) =>
      t.disabled &&
      t.userId === null &&
      t.inGameName.toLowerCase() === source.inGameName.toLowerCase(),
  );
  if (sameNameRemoved) return { kind: "reactivate", targetId: sameNameRemoved.id };
  const sameName = targets.find((t) => t.inGameName.toLowerCase() === name);
  if (sameName) {
    return {
      kind: "skip",
      reason: sameName.disabled
        ? "A removed player there has this name"
        : "Name already taken there",
    };
  }
  if (ofAccount.filter((t) => !t.disabled).length >= MAX_PLAYERS_PER_ACCOUNT) {
    return {
      kind: "skip",
      reason: `Its account already has ${MAX_PLAYERS_PER_ACCOUNT} players there`,
    };
  }
  return { kind: "new" };
}

/** Free places per battlegroup (index 1 to 3) and in the whole alliance. */
export function freePlaces(targets: readonly CopyTarget[]) {
  const active = targets.filter((t) => !t.disabled);
  const perGroup: Record<number, number> = {};
  for (const bg of [1, 2, 3]) {
    perGroup[bg] = MEMBERS_PER_BATTLEGROUP - active.filter((t) => t.battlegroup === bg).length;
  }
  return { perGroup, total: MAX_ALLIANCE_MEMBERS - active.length };
}

/** The first battlegroup that cannot take everybody chosen for it, or null when all fit. */
export function overflow(
  chosen: readonly { battlegroup: number }[],
  targets: readonly CopyTarget[],
): { battlegroup: number } | "alliance" | null {
  const free = freePlaces(targets);
  if (chosen.length > free.total) return "alliance";
  for (const bg of [1, 2, 3]) {
    if (chosen.filter((c) => c.battlegroup === bg).length > (free.perGroup[bg] ?? 0)) {
      return { battlegroup: bg };
    }
  }
  return null;
}

/** The battlegroup to suggest: the player's own, or the first with room when it is full. */
export function suggestBattlegroup(
  source: CopySource,
  targets: readonly CopyTarget[],
  alreadyChosen: readonly { battlegroup: number }[],
): number {
  const free = freePlaces(targets);
  const room = (bg: number) =>
    (free.perGroup[bg] ?? 0) - alreadyChosen.filter((c) => c.battlegroup === bg).length;
  if (room(source.battlegroup) > 0) return source.battlegroup;
  return [1, 2, 3].find((bg) => room(bg) > 0) ?? source.battlegroup;
}
