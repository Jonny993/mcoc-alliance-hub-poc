import "server-only";

import {
  allianceMembers,
  notificationMutedAlliances,
  notificationOptOuts,
  notificationSends,
  seasonDefenders,
  seasons,
  users,
  warNodes,
  warPlayers,
  wars,
} from "@mcoc/db/schema";
import { and, eq, inArray, sql } from "drizzle-orm";

import { getAccess } from "@/features/auth/access";
import { mayPlan } from "@/features/auth/access-rules";
import { db } from "@/lib/db";

import type { PlanKind } from "./kinds";
import { RESEND_MINUTES } from "./messages";

const GROUPS = [1, 2, 3] as const;

export const planSubject = (kind: PlanKind, id: number, battlegroup: number) =>
  `${kind}:${id}:${battlegroup}`;

interface PlanPlayer {
  memberId: number;
  userId: string | null;
  battlegroup: number;
  /** Chose not to receive this kind, or anything of this alliance. */
  off: boolean;
  /** Fights, or defenders to place. */
  tasks: number;
}

/** The active players a plan is for, in the battlegroup they have in it. */
async function getPlayers(allianceId: number, kind: PlanKind, id: number): Promise<PlanPlayer[]> {
  const off = sql`(exists (select 1 from ${notificationOptOuts} o
      where o.user_id = m.user_id and o.kind = ${kind})
    or exists (select 1 from ${notificationMutedAlliances} q
      where q.user_id = m.user_id and q.alliance_id = ${allianceId}))`;
  const query =
    kind === "war-plan"
      ? sql`
        select m.id as member_id, m.user_id, p.battlegroup, ${off} as off,
          (select count(*)::int from ${warNodes} n where n.war_id = p.war_id
            and n.battlegroup = p.battlegroup and n.attacker_member_id = m.id) as tasks
        from ${warPlayers} p join ${allianceMembers} m on m.id = p.member_id
        where p.war_id = ${id} and m.alliance_id = ${allianceId} and m.disabled_at is null`
      : // While a war is in progress the defense follows its battlegroups, as on the page.
        sql`
        select m.id as member_id, m.user_id, coalesce(p.battlegroup, m.battlegroup) as battlegroup, ${off} as off,
          (select count(*)::int from ${seasonDefenders} d
            where d.season_id = ${id} and d.member_id = m.id) as tasks
        from ${allianceMembers} m left join ${warPlayers} p on p.member_id = m.id
          and p.war_id = (select w.id from ${wars} w where w.season_id = ${id}
            order by w.number desc limit 1)
        where m.alliance_id = ${allianceId} and m.disabled_at is null`;
  const { rows } = await db().execute<{
    member_id: number;
    user_id: string | null;
    battlegroup: number;
    off: boolean;
    tasks: number;
  }>(query);
  return rows.map(({ user_id, member_id, ...row }) => ({
    userId: user_id,
    memberId: member_id,
    ...row,
  }));
}

/** Nodes with an attacker, or defenders placed, in each battlegroup. */
async function getFilled(kind: PlanKind, id: number): Promise<Map<number, number>> {
  const { rows } = await db().execute<{ battlegroup: number; filled: number }>(
    kind === "war-plan"
      ? sql`select battlegroup, count(*)::int as filled from ${warNodes}
          where war_id = ${id} and attacker_member_id is not null group by battlegroup`
      : sql`select battlegroup, count(*)::int as filled from ${seasonDefenders}
          where season_id = ${id} group by battlegroup`,
  );
  return new Map(rows.map((row) => [row.battlegroup, row.filled]));
}

export interface PlanGroup {
  battlegroup: number;
  filled: number;
  /** Who receives it if it is sent now. */
  recipients: { userId: string; memberId: number; tasks: number }[];
  /** Players nobody can reach: they have no linked account. */
  withoutAccount: number;
  /** Players who chose not to receive this kind. */
  off: number;
  lastSent: { at: Date; by: string | null } | null;
}

/** Each battlegroup of a plan: how far it is, who would receive it and when it was last sent. */
export async function getPlanGroups(
  allianceId: number,
  kind: PlanKind,
  id: number,
): Promise<PlanGroup[]> {
  const [players, filled, sends] = await Promise.all([
    getPlayers(allianceId, kind, id),
    getFilled(kind, id),
    db()
      .select({
        subject: notificationSends.subject,
        at: notificationSends.sentAt,
        by: sql<string | null>`coalesce((select m.in_game_name from ${allianceMembers} m
          where m.alliance_id = ${allianceId} and m.user_id = ${notificationSends.sentBy}
          order by (m.role = 'officer') desc, m.id limit 1), ${users.name})`,
      })
      .from(notificationSends)
      .leftJoin(users, eq(users.id, notificationSends.sentBy))
      .where(
        and(
          eq(notificationSends.allianceId, allianceId),
          inArray(
            notificationSends.subject,
            GROUPS.map((bg) => planSubject(kind, id, bg)),
          ),
        ),
      ),
  ]);
  return GROUPS.map((battlegroup) => {
    const group = players.filter((player) => player.battlegroup === battlegroup);
    const sent = sends.find((row) => row.subject === planSubject(kind, id, battlegroup));
    return {
      battlegroup,
      filled: filled.get(battlegroup) ?? 0,
      recipients: group.flatMap(({ userId, memberId, off, tasks }) =>
        userId && !off ? [{ userId, memberId, tasks }] : [],
      ),
      withoutAccount: group.filter((player) => !player.userId).length,
      off: group.filter((player) => player.userId && player.off).length,
      lastSent: sent ? { at: sent.at, by: sent.by } : null,
    };
  });
}

/** What the "Notify" button needs, without the accounts. Null for who cannot send. */
export async function getPlanSummary(kind: PlanKind, id: number) {
  try {
    const access = await getAccess();
    if (!access || !mayPlan(access.role)) return null;
    const groups = await getPlanGroups(access.allianceId, kind, id);
    return groups.map(({ recipients, ...group }) => ({ ...group, people: recipients.length }));
  } catch (error) {
    // The plan itself must open even when this cannot be read.
    console.error("Notification audience unavailable", error);
    return null;
  }
}
export type PlanGroupSummary = NonNullable<Awaited<ReturnType<typeof getPlanSummary>>>[number];

/** The open plan of an alliance, with its name; undefined when it cannot be sent (any more). */
export async function findOpenPlan(allianceId: number, kind: PlanKind, id: number) {
  if (kind === "defense-plan") {
    const [season] = await db().select().from(seasons).where(eq(seasons.id, id)).limit(1);
    if (!season || season.allianceId !== allianceId || season.closedAt) return undefined;
    return { season, war: undefined };
  }
  const [row] = await db()
    .select({
      season: seasons,
      war: wars,
      latest: sql<boolean>`not exists (select 1 from ${wars} o
        where o.season_id = ${wars.seasonId} and o.number > ${wars.number})`,
    })
    .from(wars)
    .innerJoin(seasons, eq(seasons.id, wars.seasonId))
    .where(eq(wars.id, id))
    .limit(1);
  if (!row || row.season.allianceId !== allianceId || row.season.closedAt) return undefined;
  if (row.war.result || (!row.latest && !row.war.reopenedAt)) return undefined;
  return { season: row.season, war: row.war };
}

/**
 * Takes the right to send a plan now. One statement on one row, so of two officers (or two taps)
 * at the same moment only one gets it.
 */
export async function claimSend(input: {
  allianceId: number;
  subject: string;
  sentBy: string | null;
  recipients: number;
}): Promise<boolean> {
  const claimed = await db()
    .insert(notificationSends)
    .values(input)
    .onConflictDoUpdate({
      target: [notificationSends.allianceId, notificationSends.subject],
      set: { sentBy: input.sentBy, recipients: input.recipients, sentAt: sql`now()` },
      setWhere: sql`${notificationSends.sentAt} <= now() - make_interval(mins => ${RESEND_MINUTES})`,
    })
    .returning({ subject: notificationSends.subject });
  return claimed.length > 0;
}

/** Gives the right back when nothing was sent. */
export async function releaseSend(allianceId: number, subject: string) {
  await db()
    .delete(notificationSends)
    .where(
      and(eq(notificationSends.allianceId, allianceId), eq(notificationSends.subject, subject)),
    );
}
