import "server-only";

import { activityLog, allianceMembers, alliances, users } from "@mcoc/db/schema";
import { and, count, desc, eq, sql, type SQL } from "drizzle-orm";

import { db } from "@/lib/db";

import { asDevice, type Device } from "./device";
import { onlineMinutes } from "./paths";

export interface ActivityFilter {
  kind?: "visit" | "change" | undefined;
  userId?: string | undefined;
  section?: string | undefined;
  allianceId?: number | undefined;
  page: number;
  pageSize: number;
}

export interface ActivityRow {
  id: number;
  who: string;
  userId: string;
  kind: "visit" | "change";
  device: Device | null;
  section: string;
  summary: string;
  alliance: string | null;
  createdAt: Date;
  lastAt: Date;
}

export interface Person {
  userId: string;
  name: string;
  lastSeenAt: Date | null;
  device: Device | null;
  online: boolean;
  /** The section of their latest visit. */
  where: string | null;
}

/**
 * The name people know: the in-game name when the account is linked to a player, else the
 * account's. An account with several players is named after the one it has had longest.
 */
const personName = sql<string>`coalesce((select o.in_game_name from ${allianceMembers} o
  where o.user_id = ${users.id} and o.disabled_at is null
  order by o.linked_at, o.id limit 1), min(${allianceMembers.inGameName}), ${users.name})`;

/** Everybody with an account: who is online now and when each person was last seen. */
export async function getPeople(): Promise<Person[]> {
  const rows = await db()
    .select({
      userId: users.id,
      name: personName,
      lastSeenAt: users.lastSeenAt,
      device: users.lastDevice,
      online: sql<boolean>`${users.lastSeenAt} > now() - make_interval(mins => ${onlineMinutes})`,
      where: sql<
        string | null
      >`(select ${activityLog.section} from ${activityLog} where ${activityLog.userId} = ${users.id} and ${activityLog.kind} = 'visit' order by ${activityLog.lastAt} desc limit 1)`,
    })
    .from(users)
    .leftJoin(allianceMembers, eq(allianceMembers.userId, users.id))
    .groupBy(users.id)
    .orderBy(sql`${users.lastSeenAt} desc nulls last`, users.name);
  return rows.map((row) => ({
    ...row,
    device: asDevice(row.device),
    online: row.online === true,
  }));
}

/** One page of the log, newest first, and whether there is another one. */
export async function getActivity(
  filter: ActivityFilter,
): Promise<{ rows: ActivityRow[]; pages: number; total: number }> {
  const conditions: SQL[] = [];
  if (filter.kind) conditions.push(eq(activityLog.kind, filter.kind));
  if (filter.userId) conditions.push(eq(activityLog.userId, filter.userId));
  if (filter.section) conditions.push(eq(activityLog.section, filter.section));
  if (filter.allianceId) conditions.push(eq(activityLog.allianceId, filter.allianceId));
  const where = conditions.length ? and(...conditions) : undefined;
  const counted = db().select({ total: count() }).from(activityLog).where(where);
  const rowsQuery = db()
    .select({
      id: activityLog.id,
      who: sql<string>`coalesce((select m.in_game_name from ${allianceMembers} m where m.id = ${activityLog.memberId}), (select o.in_game_name from ${allianceMembers} o where o.user_id = ${users.id} order by (o.disabled_at is not null), o.linked_at, o.id limit 1), ${users.name})`,
      userId: users.id,
      kind: activityLog.kind,
      device: activityLog.device,
      section: activityLog.section,
      summary: activityLog.summary,
      alliance: alliances.tag,
      createdAt: activityLog.createdAt,
      lastAt: activityLog.lastAt,
    })
    .from(activityLog)
    .innerJoin(users, eq(users.id, activityLog.userId))
    .leftJoin(alliances, eq(alliances.id, activityLog.allianceId))
    .where(where)
    .orderBy(desc(activityLog.lastAt))
    .limit(filter.pageSize)
    .offset(filter.page * filter.pageSize);
  const [rows, [counts]] = await Promise.all([rowsQuery, counted]);
  return {
    rows: rows.map((row) => ({ ...row, device: asDevice(row.device) })),
    total: counts?.total ?? 0,
    pages: Math.max(1, Math.ceil((counts?.total ?? 0) / filter.pageSize)),
  };
}

/** The alliances the log can be filtered on. */
export async function getFilterAlliances(): Promise<{ id: number; tag: string; slug: string }[]> {
  return db()
    .select({ id: alliances.id, tag: alliances.tag, slug: alliances.slug })
    .from(alliances)
    .orderBy(alliances.tag);
}
