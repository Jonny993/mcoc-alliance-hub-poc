import "server-only";

import { allianceMembers } from "@mcoc/db/schema";
import { and, eq, isNull } from "drizzle-orm";

import { getAccess } from "@/features/auth/access";
import { mayEditRoster } from "@/features/auth/access-rules";
import { db } from "@/lib/db";

/**
 * Who may change a member's roster: the member (through their linked account), the officers of
 * the alliance and the hub admin. The member must belong to the alliance being looked at. Every
 * roster action goes through this function, so the rule lives in one place.
 */
export async function canEditRoster(memberId: number): Promise<boolean> {
  const access = await getAccess();
  if (!access || !mayEditRoster(access, memberId)) return false;
  const [member] = await db()
    .select({ id: allianceMembers.id })
    .from(allianceMembers)
    .where(
      and(
        eq(allianceMembers.id, memberId),
        eq(allianceMembers.allianceId, access.allianceId),
        isNull(allianceMembers.disabledAt),
      ),
    )
    .limit(1);
  return Boolean(member);
}

/** The member whose roster is shown: the requested one if it exists, else the first member. */
export function resolveRosterMember<T extends { id: number }>(
  members: readonly T[],
  requestedId: number | undefined,
): T | undefined {
  return members.find((member) => member.id === requestedId) ?? members[0];
}
