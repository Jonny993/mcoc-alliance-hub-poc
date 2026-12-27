import "server-only";

import {
  allianceMembers,
  attackChecks,
  notificationOptOuts,
  reminderPreferences,
  seasons,
  warPlayers,
  wars,
  type ReminderHours,
} from "@mcoc/db/schema";
import { sql } from "drizzle-orm";

import { getAccess } from "@/features/auth/access";
import { mayPlan } from "@/features/auth/access-rules";
import { db } from "@/lib/db";

import { byMissing, type Answer, type CheckedPlayer } from "./rules";
import { attackRunning } from "./running";

export interface AttackCheck {
  running: boolean;
  /** The viewer's own answer, when they play in this war. */
  mine: { battlegroup: number; joined: Answer; everyHours: ReminderHours; off: boolean } | null;
  /** The players of the battlegroup, for officers. */
  players: CheckedPlayer[] | null;
}

/** Who joined the attack of a war. Null when it cannot be read: the plan must open anyway. */
export async function getAttackCheck(
  warId: number,
  battlegroup: number,
): Promise<AttackCheck | null> {
  try {
    const access = await getAccess();
    if (!access) return null;
    const { rows } = await db().execute<{
      running: boolean;
      member_id: number;
      battlegroup: number;
      name: string;
      linked: boolean;
      off: boolean;
      joined: Answer;
      every_hours: ReminderHours;
    }>(sql`
      select ${attackRunning} as running, p.member_id, p.battlegroup, m.in_game_name as name,
        m.user_id is not null as linked, c.joined, coalesce(r.every_hours, 4) as every_hours,
        exists (select 1 from ${notificationOptOuts} n
          where n.user_id = m.user_id and n.kind = 'attack-reminder') as off
      from ${warPlayers} p
      join ${wars} w on w.id = p.war_id
      join ${seasons} s on s.id = w.season_id
      join ${allianceMembers} m on m.id = p.member_id
      left join ${attackChecks} c on c.war_id = p.war_id and c.member_id = p.member_id
      left join ${reminderPreferences} r on r.user_id = m.user_id
      where p.war_id = ${warId} and s.alliance_id = ${access.allianceId}
        and m.disabled_at is null
    `);
    const mine = rows.find((row) => row.member_id === access.memberId);
    return {
      running: rows[0]?.running ?? false,
      mine: mine
        ? {
            battlegroup: mine.battlegroup,
            joined: mine.joined,
            everyHours: mine.every_hours,
            off: mine.off,
          }
        : null,
      players: mayPlan(access.role)
        ? rows
            .filter((row) => row.battlegroup === battlegroup)
            .map((row): CheckedPlayer => ({
              memberId: row.member_id,
              name: row.name,
              joined: row.joined,
              unreachable: !row.linked ? "no-account" : row.off ? "off" : null,
            }))
            .sort(byMissing)
        : null,
    };
  } catch (error) {
    console.error("Attack check unavailable", error);
    return null;
  }
}
