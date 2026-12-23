/** Cookie with the battlegroup last picked on a war page. It is scoped to the address of that page. */
export const BATTLEGROUP_COOKIE = "battlegroup";

/**
 * The cookie value. It carries the player, so that a choice made as one player (the hub admin can
 * change who "This is me" points to) does not hide the group of another.
 */
export function rememberedValue(memberId: number | null | undefined, battlegroup: number): string {
  return `${memberId ?? 0}.${battlegroup}`;
}

const isBattlegroup = (value: number | undefined): value is number =>
  value !== undefined && [1, 2, 3].includes(value);

/**
 * The battlegroup a war page opens on: the one in the address, otherwise the one this player last
 * picked on this page, otherwise the player's own, otherwise BG1.
 */
export function pickBattlegroup({
  requested,
  remembered,
  members,
  memberId,
}: {
  requested: number | undefined;
  remembered: string | undefined;
  members: readonly { id: number; battlegroup: number }[];
  memberId: number | null | undefined;
}): number {
  if (isBattlegroup(requested)) return requested;
  const last = [1, 2, 3].find((bg) => rememberedValue(memberId, bg) === remembered);
  return last ?? members.find((member) => member.id === memberId)?.battlegroup ?? 1;
}
