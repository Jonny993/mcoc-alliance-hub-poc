import "server-only";

import {
  rosterEntries,
  seasonDefenders,
  seasons,
  warNodeDeaths,
  warNodes,
  warTeamChampions,
  wars,
} from "@mcoc/db/schema";
import { sql } from "drizzle-orm";

import { db } from "@/lib/db";

/*
 * Deleting a roster takes the member's open-war and defense plans with it. Closed seasons and
 * closed wars are history and stay as they are. A war is open when its season is open and it is the
 * latest of the season, or an officer reopened it (the same rule as `isWarClosed`).
 */

const openWars = sql`
  select w.id from ${wars} w join ${seasons} s on s.id = w.season_id
  where s.closed_at is null
    and (w.reopened_at is not null
      or w.number = (select max(o.number) from ${wars} o where o.season_id = w.season_id))`;

export interface RosterDeletionPreview {
  champions: number;
  /** Defenders placed on the defense of the open season. */
  defenders: number;
  /** Nodes of open wars where the member is the planned attacker. */
  plannedFights: number;
}

/** What {@link deleteRoster} would remove, for the confirmation. */
export async function previewRosterDeletion(memberId: number): Promise<RosterDeletionPreview> {
  const result = await db().execute(sql`
    select
      (select count(*) from ${rosterEntries} where member_id = ${memberId})::int as champions,
      (select count(*) from ${seasonDefenders} d join ${seasons} s on s.id = d.season_id
        where d.member_id = ${memberId} and s.closed_at is null)::int as defenders,
      (select count(*) from ${warNodes} n
        where n.attacker_member_id = ${memberId} and n.war_id in (${openWars}))::int as planned_fights
  `);
  const row = result.rows[0] as
    { champions: number; defenders: number; planned_fights: number } | undefined;
  return {
    champions: row?.champions ?? 0,
    defenders: row?.defenders ?? 0,
    plannedFights: row?.planned_fights ?? 0,
  };
}

/**
 * Deletes the roster of a member, their defenders on the open season defense and, in open wars,
 * their planned fights (the attacker on the node, the deaths recorded for it) and the champions they
 * bring. One statement, so it happens whole or not at all (the HTTP driver has no transactions).
 */
export async function deleteRoster(memberId: number): Promise<void> {
  await db().execute(sql`
    with fights as (
      select n.id from ${warNodes} n
      where n.attacker_member_id = ${memberId} and n.war_id in (${openWars})
    ), deaths as (
      delete from ${warNodeDeaths} where war_node_id in (select id from fights)
    ), nodes as (
      update ${warNodes} set attacker_member_id = null, attacker_champion_id = null,
        attacker_stars = null
      where id in (select id from fights)
    ), team as (
      delete from ${warTeamChampions}
      where member_id = ${memberId} and war_id in (${openWars})
    ), defense as (
      delete from ${seasonDefenders} d using ${seasons} s
      where d.member_id = ${memberId} and s.id = d.season_id and s.closed_at is null
    )
    delete from ${rosterEntries} where member_id = ${memberId}
  `);
}
