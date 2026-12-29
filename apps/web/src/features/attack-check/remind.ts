import "server-only";

import {
  allianceMembers,
  alliances,
  attackChecks,
  notificationMutedAlliances,
  notificationOptOuts,
  reminderPreferences,
  seasons,
  warPlayers,
  wars,
  type SeasonKind,
} from "@mcoc/db/schema";
import { and, eq, inArray, sql } from "drizzle-orm";

import { attackReminderMessage, RESEND_MINUTES } from "@/features/notifications/messages";
import { notify } from "@/features/notifications/notify";
import { warLabel } from "@/features/war/types";
import { db } from "@/lib/db";

import { EARLY_MINUTES, isNight, LAST_CALL_GAP_MINUTES, LAST_CALL_MINUTES } from "./rules";
import { attackEndsAt, attackRunning } from "./running";

export const reminderSubject = (warId: number, battlegroup: number) =>
  `attack-reminder:${warId}:${battlegroup}`;

/** A phone that was off for longer gets the next one: an old one could ring at night. */
const TTL_SECONDS = 60 * 60;

interface Target extends Record<string, unknown> {
  war_id: number;
  member_id: number;
  user_id: string;
  battlegroup: number;
  number: number;
  kind: SeasonKind;
  alliance_id: number;
  tag: string;
  slug: string;
  time_zone: string | null;
}

/** Players of the wars being fought who did not say they joined and can be reached. */
async function getTargets(where: ReturnType<typeof sql>): Promise<Target[]> {
  const { rows } = await db().execute<Target>(sql`
    select p.war_id, p.member_id, m.user_id, p.battlegroup, w.number, s.kind, s.alliance_id,
      a.tag, a.slug, r.time_zone
    from ${wars} w
    join ${seasons} s on s.id = w.season_id
    join ${alliances} a on a.id = s.alliance_id
    join ${warPlayers} p on p.war_id = w.id
    join ${allianceMembers} m on m.id = p.member_id
    left join ${attackChecks} c on c.war_id = p.war_id and c.member_id = p.member_id
    left join ${reminderPreferences} r on r.user_id = m.user_id
    where ${attackRunning} and m.disabled_at is null and m.user_id is not null
      and c.joined is distinct from true
      and not exists (select 1 from ${notificationOptOuts} n
        where n.user_id = m.user_id and n.kind = 'attack-reminder')
      and not exists (select 1 from ${notificationMutedAlliances} q
        where q.user_id = m.user_id and q.alliance_id = s.alliance_id)
      and ${where}
  `);
  return rows;
}

/**
 * Takes the right to remind these players of one war. One statement, so two runs, or a run and an
 * officer, never remind the same player together. Returns who can be reminded.
 */
async function claim(warId: number, memberIds: readonly number[]): Promise<Set<number>> {
  const claimed = await db()
    .insert(attackChecks)
    .values(memberIds.map((memberId) => ({ warId, memberId, remindedAt: sql`now()` })))
    .onConflictDoUpdate({
      target: [attackChecks.warId, attackChecks.memberId],
      set: { remindedAt: sql`now()` },
      setWhere: sql`${attackChecks.joined} is distinct from true and (${attackChecks.remindedAt} is null
        or ${attackChecks.remindedAt} <= now() - make_interval(mins => ${RESEND_MINUTES}))`,
    })
    .returning({ memberId: attackChecks.memberId });
  return new Set(claimed.map((row) => row.memberId));
}

/** Asks the players of one battlegroup of one war. Returns how many were asked. */
async function remind(targets: readonly Target[]): Promise<number> {
  const [first] = targets;
  if (!first) return 0;
  const { war_id: warId, battlegroup, alliance_id: allianceId, tag, slug } = first;
  const claimed = await claim(
    warId,
    targets.map((target) => target.member_id),
  );
  const message = attackReminderMessage({
    tag,
    label: warLabel({ kind: first.kind }, { number: first.number }),
    battlegroup,
  });
  try {
    return await notify(
      {
        allianceId,
        kind: "attack-reminder",
        subject: reminderSubject(warId, battlegroup),
        href: `/${slug}/war?war=${warId}&bg=${battlegroup}`,
        // One row in the list for the whole war, not one every few hours.
        replace: true,
        ttlSeconds: TTL_SECONDS,
      },
      targets
        .filter((target) => claimed.has(target.member_id))
        .map((target) => ({
          userId: target.user_id,
          memberId: target.member_id,
          ...message,
        })),
    );
  } catch (error) {
    // Nobody was asked: the next run tries again.
    await db()
      .update(attackChecks)
      .set({ remindedAt: null })
      .where(and(eq(attackChecks.warId, warId), inArray(attackChecks.memberId, [...claimed])));
    throw error;
  }
}

/** An officer asks again the players of a battlegroup, now. */
export async function remindNow(
  allianceId: number,
  warId: number,
  battlegroup: number,
): Promise<number> {
  return remind(
    await getTargets(sql`w.id = ${warId} and s.alliance_id = ${allianceId}
      and p.battlegroup = ${battlegroup}`),
  );
}

/**
 * The scheduled run: asks everybody whose time has come, or for whom the attack is about to end,
 * and for whom it is not night. Costs one query when there is nobody to ask.
 */
export async function remindDue(now: Date): Promise<{ reminded: number; failed: number }> {
  const asked = sql`coalesce(greatest(c.reminded_at, c.answered_at), '-infinity')`;
  const hoursPassed = sql`${asked} <= now() - make_interval(
    hours => coalesce(r.every_hours, 4)::int, mins => -${EARLY_MINUTES}::int)`;
  // Once, whatever their hours. The run comes every hour, so it starts a little before the mark.
  const lastCall = sql`${attackEndsAt} <= now()
      + make_interval(mins => ${LAST_CALL_MINUTES + EARLY_MINUTES}::int)
    and ${asked} < ${attackEndsAt}
      - make_interval(mins => ${LAST_CALL_MINUTES + LAST_CALL_GAP_MINUTES}::int)`;
  const due = await getTargets(sql`(${hoursPassed} or (${lastCall}))`);
  const groups = Map.groupBy(
    due.filter((target) => !isNight(target.time_zone, now)),
    (target) => reminderSubject(target.war_id, target.battlegroup),
  );
  let reminded = 0;
  let failed = 0;
  for (const targets of groups.values()) {
    try {
      reminded += await remind(targets);
    } catch (error) {
      console.error("Attack reminder not sent", error);
      failed += 1;
    }
  }
  return { reminded, failed };
}
