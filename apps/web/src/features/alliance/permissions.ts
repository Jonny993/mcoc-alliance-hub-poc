import "server-only";

import { allianceAccounts, allianceInvites, allianceMembers } from "@mcoc/db/schema";
import { and, eq, isNotNull } from "drizzle-orm";

import { getAccess, getMyAlliances, getViewer } from "@/features/auth/access";
import { mayDemote, mayManage } from "@/features/auth/access-rules";
import { db } from "@/lib/db";

/** Only the admin of the hub creates, renames and deletes alliances. */
export async function isHubAdmin(): Promise<boolean> {
  return (await getViewer()).hubAdmin;
}

/**
 * The globals and bans are shared by every alliance: the hub admin and the officers of any
 * alliance keep them up to date. The dates stay with the hub admin.
 */
export async function canEditGame(): Promise<boolean> {
  const viewer = await getViewer();
  return viewer.hubAdmin || viewer.memberships.some((row) => mayManage(viewer, row.allianceId));
}

/** Officers and the hub admin manage an alliance: the given one, else the one of the address. */
export async function canManageAlliance(allianceId?: number): Promise<boolean> {
  const viewer = await getViewer();
  // The hub admin manages every alliance that was not deleted.
  if (viewer.hubAdmin) {
    return (
      allianceId === undefined || (await getMyAlliances()).some((entry) => entry.id === allianceId)
    );
  }
  const id = allianceId ?? (await getAccess())?.allianceId;
  return id !== undefined && mayManage(viewer, id);
}

const owned = { member: allianceMembers, account: allianceAccounts, invite: allianceInvites };

/**
 * The same for something named by id in a request: what counts is the alliance it belongs to,
 * never the one the request claims. A disabled member is managed by nobody, not even the hub admin:
 * the only thing to do with them is to re-enable them.
 */
export async function canManageRow(kind: keyof typeof owned, id: number): Promise<boolean> {
  if (kind === "member" && (await isDisabled(id))) return false;
  const viewer = await getViewer();
  if (viewer.hubAdmin) return true;
  const table = owned[kind];
  const [row] = await db()
    .select({ allianceId: table.allianceId })
    .from(table)
    .where(eq(table.id, id))
    .limit(1);
  return row !== undefined && mayManage(viewer, row.allianceId);
}

async function isDisabled(memberId: number): Promise<boolean> {
  const [row] = await db()
    .select({ id: allianceMembers.id })
    .from(allianceMembers)
    .where(and(eq(allianceMembers.id, memberId), isNotNull(allianceMembers.disabledAt)))
    .limit(1);
  return row !== undefined;
}

/** Whether the viewer may take away the rights of this player (see `mayDemote`). */
export async function canDemote(memberId: number): Promise<boolean> {
  const viewer = await getViewer();
  if (viewer.hubAdmin) return true;
  const [member] = await db()
    .select({
      role: allianceMembers.role,
      userId: allianceMembers.userId,
      officerAppointedBy: allianceMembers.officerAppointedBy,
    })
    .from(allianceMembers)
    .where(eq(allianceMembers.id, memberId))
    .limit(1);
  return member !== undefined && mayDemote(viewer, member);
}

/**
 * The same for the player an account is linked to, if any. The account of a disabled member stays:
 * without it they could not be recognised, nor come back on their own.
 */
export async function canRemoveAccount(accountId: number): Promise<boolean> {
  // An account can play several players of the alliance: all of them must be the viewer's to touch.
  const players = await db()
    .select({ id: allianceMembers.id, disabledAt: allianceMembers.disabledAt })
    .from(allianceAccounts)
    .innerJoin(
      allianceMembers,
      and(
        eq(allianceMembers.allianceId, allianceAccounts.allianceId),
        eq(allianceMembers.userId, allianceAccounts.userId),
      ),
    )
    .where(eq(allianceAccounts.id, accountId));
  for (const player of players) {
    if (player.disabledAt !== null || !(await canDemote(player.id))) return false;
  }
  return true;
}
