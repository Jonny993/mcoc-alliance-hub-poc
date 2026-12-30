import "server-only";

import {
  allianceInvites,
  allianceMembers,
  MAX_PLAYERS_PER_ACCOUNT,
  MEMBERS_PER_BATTLEGROUP,
  seasonDefenders,
  seasons,
} from "@mcoc/db/schema";
import { sql, type SQL } from "drizzle-orm";

import { db } from "@/lib/db";

/*
 * Removing a member only disables them (see `alliance_members.disabled_at`). Each change is one
 * statement, so it happens whole or not at all (the HTTP driver has no transactions).
 */

/**
 * What goes with disabling the members of the `gone` CTE: they leave the defense of the open season
 * and their player links stop working. Closed seasons and war plans are left as they are.
 */
const cleanUp = sql`
  defense as (
    delete from ${seasonDefenders} d using gone g, ${seasons} s
    where d.member_id = g.id and s.id = d.season_id and s.closed_at is null
  ),
  links as (
    update ${allianceInvites} i set revoked_at = now() from gone g
    where i.member_id = g.id and i.revoked_at is null
  )`;

export async function disableMember(memberId: number, byUserId: string | null): Promise<void> {
  await db().execute(sql`
    with gone as (
      update ${allianceMembers} set disabled_at = now(), disabled_by = ${byUserId}, updated_at = now()
      where id = ${memberId} and disabled_at is null
      returning id
    ), ${cleanUp}
    select id from gone
  `);
}

/**
 * Brings a disabled player back as a member of a battlegroup. When it is full, `swapWith` names a
 * member of it who is disabled in their place. False when nothing could be done.
 */
export async function reenableMember(input: {
  memberId: number;
  battlegroup: number;
  swapWith: number | null;
  byUserId: string | null;
}): Promise<boolean> {
  const { memberId, battlegroup, swapWith, byUserId } = input;
  const hasRoom: SQL = sql`(select count(*) from ${allianceMembers} o
    where o.alliance_id = m.alliance_id and o.battlegroup = ${battlegroup}
      and o.disabled_at is null) < ${MEMBERS_PER_BATTLEGROUP}`;
  // An account plays at most MAX_PLAYERS_PER_ACCOUNT players of an alliance, removed ones apart.
  const accountHasRoom: SQL = sql`(m.user_id is null or (select count(*) from ${allianceMembers} a
    where a.alliance_id = m.alliance_id and a.user_id = m.user_id and a.disabled_at is null)
    < ${MAX_PLAYERS_PER_ACCOUNT})`;
  const result = await db().execute(sql`
    with target as (
      select id, alliance_id from ${allianceMembers}
      where id = ${memberId} and disabled_at is not null
    ), gone as (
      update ${allianceMembers} m
      set disabled_at = now(), disabled_by = ${byUserId}, updated_at = now()
      from target t
      where m.id = ${swapWith}::int and m.alliance_id = t.alliance_id
        and m.battlegroup = ${battlegroup} and m.disabled_at is null
      returning m.id
    ), ${cleanUp}
    update ${allianceMembers} m
    set disabled_at = null, disabled_by = null, role = 'member', officer_appointed_by = null,
        battlegroup = ${battlegroup}::smallint, updated_at = now()
    from target t
    where m.id = t.id and ${accountHasRoom}
      and ${swapWith === null ? hasRoom : sql`exists (select 1 from gone)`}
    returning m.id
  `);
  return result.rows.length > 0;
}

/**
 * Whether this account was removed from this alliance: only the hub admin lets it back in. An
 * account that still plays another player there was not removed, only that player was.
 */
export async function isDisabledIn(allianceId: number, userId: string): Promise<boolean> {
  const result = await db().execute(sql`
    select 1 from ${allianceMembers}
    where alliance_id = ${allianceId} and user_id = ${userId} and disabled_at is not null
      and not exists (select 1 from ${allianceMembers} o
        where o.alliance_id = ${allianceId} and o.user_id = ${userId} and o.disabled_at is null)
    limit 1
  `);
  return result.rows.length > 0;
}
