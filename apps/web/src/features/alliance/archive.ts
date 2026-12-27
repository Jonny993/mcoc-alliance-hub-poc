import "server-only";

import { allianceInvites, allianceMembers, alliances } from "@mcoc/db/schema";
import { sql } from "drizzle-orm";

import { db } from "@/lib/db";

/*
 * Deleting an alliance only archives it (see `alliances.archived_at`). Each change is one
 * statement, so it happens whole or not at all (the HTTP driver has no transactions).
 */

/**
 * Hides the alliance and disables its active members with the same instant, which is how a restore
 * tells them from those removed earlier. Invite links stop working. Seasons, wars, defense,
 * rosters and account links are left as they are. False when there was nothing to delete.
 */
export async function archiveAlliance(
  allianceId: number,
  byUserId: string | null,
): Promise<boolean> {
  const result = await db().execute(sql`
    with gone as (
      update ${alliances} set archived_at = now(), archived_by = ${byUserId}, updated_at = now()
      where id = ${allianceId} and archived_at is null
      returning id, archived_at
    ), members as (
      update ${allianceMembers} m
      set disabled_at = g.archived_at, disabled_by = ${byUserId}, updated_at = now()
      from gone g
      where m.alliance_id = g.id and m.disabled_at is null
    ), links as (
      update ${allianceInvites} i set revoked_at = now() from gone g
      where i.alliance_id = g.id and i.revoked_at is null
    )
    select id from gone
  `);
  return result.rows.length > 0;
}

/** Brings a deleted alliance back, with the members it had when it was deleted. */
export async function unarchiveAlliance(allianceId: number): Promise<boolean> {
  // `gone` reads the instant before `back` clears it: both see the data as it was.
  const result = await db().execute(sql`
    with gone as (
      select id, archived_at from ${alliances}
      where id = ${allianceId} and archived_at is not null
    ), members as (
      update ${allianceMembers} m
      set disabled_at = null, disabled_by = null, updated_at = now()
      from gone g
      where m.alliance_id = g.id and m.disabled_at = g.archived_at
    ), back as (
      update ${alliances} a set archived_at = null, archived_by = null, updated_at = now()
      from gone g
      where a.id = g.id
      returning a.id
    )
    select id from back
  `);
  return result.rows.length > 0;
}
