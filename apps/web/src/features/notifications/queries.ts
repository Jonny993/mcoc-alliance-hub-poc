import "server-only";

import {
  allianceAccounts,
  allianceMembers,
  alliances,
  attackChecks,
  notificationMutedAlliances,
  notificationOptOuts,
  notifications,
  reminderPreferences,
  seasons,
  wars,
  type ReminderHours,
} from "@mcoc/db/schema";
import { and, asc, desc, eq, inArray, isNull, sql } from "drizzle-orm";

import { getAccess, getMyAlliances, getViewer, type Viewer } from "@/features/auth/access";
import { mayPlan } from "@/features/auth/access-rules";
import { attackRunning } from "@/features/attack-check/running";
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
  // Nothing from a deleted alliance: there is nowhere to open it.
  const mine = and(
    eq(notifications.userId, viewer.userId),
    sql`not exists (select 1 from ${alliances} a
      where a.id = ${notifications.allianceId} and a.archived_at is not null)`,
  );
  if (viewer.hubAdmin) return mine;
  return and(
    mine,
    inArray(
      notifications.allianceId,
      viewer.memberships.map((row) => row.allianceId),
    ),
  );
}

const subjectId = sql`split_part(${notifications.subject}, ':', 2)`;

/**
 * What it was about is over: the war has a result or a newer one closed it, the season ended, or
 * the join request was answered. It stays in the list but opens nothing.
 */
export const isExpired = sql<boolean>`case ${notifications.kind}
  when 'war-plan' then not exists (select 1 from ${wars} w join ${seasons} s on s.id = w.season_id
    where w.id = ${subjectId}::int and s.closed_at is null and w.result is null
      and (w.reopened_at is not null or not exists (select 1 from ${wars} o
        where o.season_id = w.season_id and o.number > w.number)))
  when 'attack-reminder' then not exists (select 1 from ${wars} w
    join ${seasons} s on s.id = w.season_id
    where w.id = ${subjectId}::int and ${attackRunning})
  when 'defense-plan' then not exists (select 1 from ${seasons} s
    where s.id = ${subjectId}::int and s.closed_at is null)
  when 'join-request' then not exists (select 1 from ${allianceAccounts} a
    where 'account:' || a.user_id = ${notifications.subject}
      and a.alliance_id = notifications.alliance_id
      and not exists (select 1 from ${allianceMembers} m
        where m.alliance_id = a.alliance_id and m.user_id = a.user_id))
  else false end`;

/**
 * The person acted on it: for the attack question, their account, in that alliance, answered it
 * after it was sent, "Not yet" and a taken-back answer included. A later reminder of the same war
 * is a new row, so it starts active. It still opens, so the answer can be changed.
 * The columns of `notifications` are written with their table: Drizzle prints them bare, and in
 * this subquery a bare `created_at` or `user_id` would mean the ones of `alliance_members`.
 */
export const isHandled = sql<boolean>`case ${notifications.kind}
  when 'attack-reminder' then exists (select 1 from ${attackChecks} c
    join ${allianceMembers} m on m.id = c.member_id
    where c.war_id = ${subjectId}::int
      and (case when notifications.member_id is null then m.user_id = notifications.user_id
        else m.id = notifications.member_id end)
      and m.alliance_id = notifications.alliance_id
      and c.answered_at >= notifications.created_at)
  else false end`;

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
            and(
              visibleTo({ ...viewer, userId }),
              isNull(notifications.readAt),
              sql`not ${isExpired}`,
              sql`not ${isHandled}`,
            ),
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
      memberId: notifications.memberId,
      readAt: notifications.readAt,
      createdAt: notifications.createdAt,
      expired: isExpired,
      handled: isHandled,
    })
    .from(notifications)
    .where(visibleTo({ ...viewer, userId }))
    .orderBy(desc(notifications.id))
    .limit(SHOWN);
}

/** How often an account is reminded of the attack. */
export async function getReminderHours(userId: string): Promise<ReminderHours> {
  const [row] = await db()
    .select({ everyHours: reminderPreferences.everyHours })
    .from(reminderPreferences)
    .where(eq(reminderPreferences.userId, userId))
    .limit(1);
  return row?.everyHours ?? 4;
}

export async function getOptOuts(userId: string) {
  const rows = await db()
    .select({ kind: notificationOptOuts.kind })
    .from(notificationOptOuts)
    .where(eq(notificationOptOuts.userId, userId));
  return rows.map((row) => row.kind);
}

/** The alliances an account hears nothing from. */
export async function getMutedAlliances(userId: string) {
  const rows = await db()
    .select({ allianceId: notificationMutedAlliances.allianceId })
    .from(notificationMutedAlliances)
    .where(eq(notificationMutedAlliances.userId, userId));
  return rows.map((row) => row.allianceId);
}

/**
 * The alliances that can notify the viewer: those they play in, and every one for the hub admin.
 * Each with what the viewer is there.
 */
export async function getAlertAlliances(userId: string) {
  const [mine, rows, muted] = await Promise.all([
    getMyAlliances(),
    db()
      .select({
        allianceId: allianceMembers.allianceId,
        role: allianceMembers.role,
        battlegroup: allianceMembers.battlegroup,
      })
      .from(allianceMembers)
      .where(and(eq(allianceMembers.userId, userId), isNull(allianceMembers.disabledAt)))
      .orderBy(asc(allianceMembers.linkedAt), asc(allianceMembers.id)),
    getMutedAlliances(userId),
  ]);
  return mine.map((alliance) => {
    // An account with several players is an officer there if any of them is.
    const players = rows.filter((row) => row.allianceId === alliance.id);
    const member = players.find((row) => row.role === "officer") ?? players[0];
    const role = member?.role === "officer" ? "Officer" : "Member";
    return {
      id: alliance.id,
      title: `[${alliance.tag}] ${alliance.name}`,
      description: member ? `${role} · BG${member.battlegroup}` : "Admin",
      on: !muted.includes(alliance.id),
    };
  });
}
export type AlertAlliance = Awaited<ReturnType<typeof getAlertAlliances>>[number];
