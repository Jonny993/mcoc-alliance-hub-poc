import "server-only";

import { serverEnv } from "@/lib/env";

/**
 * Who may change a member's roster. The roster is personal: once accounts exist (M4, issue #49)
 * only the signed-in account linked to the member (`alliance_members.user_id`) may edit it.
 * Admins and officers will be able to view other members' rosters, never to edit them.
 *
 * Until then it follows the rule of `/admin`: open locally and on preview deployments (behind
 * Vercel login), read-only in production. Every roster action goes through this function, so the
 * rule changes in one place.
 */
export function canEditRoster(memberId: number): boolean {
  void memberId;
  return serverEnv().VERCEL_ENV !== "production";
}

/** The member whose roster is shown: the requested one if it exists, else the first member. */
export function resolveRosterMember<T extends { id: number }>(
  members: readonly T[],
  requestedId: number | undefined,
): T | undefined {
  return members.find((member) => member.id === requestedId) ?? members[0];
}
