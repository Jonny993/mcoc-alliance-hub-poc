/**
 * The battlegroup a war page opens on: the one in the address, otherwise the one the signed-in
 * player belongs to, otherwise BG1.
 */
export function pickBattlegroup(
  requested: number | undefined,
  members: readonly { id: number; battlegroup: number }[],
  memberId: number | null | undefined,
): number {
  if (requested !== undefined && [1, 2, 3].includes(requested)) return requested;
  return members.find((member) => member.id === memberId)?.battlegroup ?? 1;
}
