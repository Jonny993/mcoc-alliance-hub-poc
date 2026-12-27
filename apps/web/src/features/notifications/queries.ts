import "server-only";

import {
  allianceAccounts,
  allianceMembers,
  notificationOptOuts,
  notifications,
} from "@mcoc/db/schema";
import { and, desc, eq, inArray, isNull, sql } from "drizzle-orm";

import { getAccess, getViewer, type Viewer } from "@/features/auth/access";
import { mayPlan } from "@/features/auth/access-rules";
import { db } from "@/lib/db";

export interface NoticeCounts {
  /** Notifications the viewer has not seen. */
  unread: number;
  /** Accounts waiting to be linked in the open alliance; 0 for who cannot link them. */
  waiting: number;
  /** When they were read, so that a fresh count replaces the one on screen. */
  at: number;
}

/** An account of an alliance with no player, not even a removed one. Same rule as the Invites tab. */
const isWaiting = sql`not exists (select 1 from ${allianceMembers} m
  where m.alliance_id = ${allianceAccounts.allianceId} and m.user_id = ${allianceAccounts.userId})`;

/** The notifications a viewer may see: those of an alliance they are no longer in are left out. */
function visibleTo(viewer: Viewer & { userId: string }) {
  const mine = eq(notifications.userId, viewer.userId);
  if (viewer.hubAdmin) return mine;
  return and(
    mine,
    inArray(
      notifications.allianceId,
      viewer.memberships.map((row) => row.allianceId),
    ),
  );
}

/** The counts of the shell. Zero when they cannot be read: they must never take a page down. */
export async function getNoticeCounts(): Promise<NoticeCounts> {
  const at = Date.now();
  try {
    const viewer = await getViewer();
    const access = await getAccess();
    const { userId } = viewer;
    const [unread, waiting] = await Promise.all([
      userId
        ? db().$count(
            notifications,
            and(visibleTo({ ...viewer, userId }), isNull(notifications.readAt)),
          )
        : 0,
      access && mayPlan(access.role)
        ? db().$count(
            allianceAccounts,
            and(eq(allianceAccounts.allianceId, access.allianceId), isWaiting),
          )
        : 0,
    ]);
    return { unread, waiting, at };
  } catch (error) {
    console.error("Notification counts unavailable", error);
    return { unread: 0, waiting: 0, at };
  }
}

/** Accounts waiting in each of these alliances, for the dashboard. */
export async function getWaitingByAlliance(
  allianceIds: readonly number[],
): Promise<Map<number, number>> {
  if (allianceIds.length === 0) return new Map();
  const rows = await db()
    .select({ allianceId: allianceAccounts.allianceId, waiting: sql<number>`count(*)::int` })
    .from(allianceAccounts)
    .where(and(inArray(allianceAccounts.allianceId, [...allianceIds]), isWaiting))
    .groupBy(allianceAccounts.allianceId);
  return new Map(rows.map((row) => [row.allianceId, row.waiting]));
}

const SHOWN = 50;

/** The latest notifications of the viewer. */
export async function getNotifications(viewer: Viewer) {
  const { userId } = viewer;
  if (!userId) return [];
  return db()
    .select({
      id: notifications.id,
      kind: notifications.kind,
      title: notifications.title,
      body: notifications.body,
      href: notifications.href,
      readAt: notifications.readAt,
      createdAt: notifications.createdAt,
    })
    .from(notifications)
    .where(visibleTo({ ...viewer, userId }))
    .orderBy(desc(notifications.id))
    .limit(SHOWN);
}

export async function getOptOuts(userId: string) {
  const rows = await db()
    .select({ kind: notificationOptOuts.kind })
    .from(notificationOptOuts)
    .where(eq(notificationOptOuts.userId, userId));
  return rows.map((row) => row.kind);
}
