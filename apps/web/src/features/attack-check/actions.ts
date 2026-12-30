"use server";

import {
  allianceMembers,
  attackChecks,
  notifications,
  reminderPreferences,
  REMINDER_HOURS,
  seasons,
  warPlayers,
  wars,
} from "@mcoc/db/schema";
import { sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { getAccess } from "@/features/auth/access";
import { mayPlan } from "@/features/auth/access-rules";
import { getSessionUser } from "@/features/auth/session";
import { db } from "@/lib/db";

import { remindNow } from "./remind";
import { isTimeZone, type Answer } from "./rules";
import { attackRunning } from "./running";

const id = z.number().int().positive();
const answerSchema = z.object({
  warId: id,
  /** Somebody else, for officers. Left out: the person who asks. */
  memberId: id.optional(),
  joined: z.boolean().nullable(),
});

/** Records whether a player joined the attack; null takes the answer back. */
export async function setJoined(input: {
  warId: number;
  memberId?: number;
  joined: Answer;
}): Promise<boolean> {
  const parsed = answerSchema.safeParse(input);
  const access = await getAccess();
  if (!parsed.success || !access) return false;
  const { warId, joined } = parsed.data;
  const memberId = parsed.data.memberId ?? access.memberId;
  if (memberId === null || (memberId !== access.memberId && !mayPlan(access.role))) return false;
  // Writes only for an active player of a war of this alliance that is being fought.
  const { rows } = await db().execute<{ member_id: number }>(sql`
    insert into ${attackChecks} (war_id, member_id, joined, answered_at)
    select p.war_id, p.member_id, ${joined}::boolean,
      now()
    from ${warPlayers} p
    join ${wars} w on w.id = p.war_id
    join ${seasons} s on s.id = w.season_id
    join ${allianceMembers} m on m.id = p.member_id
    where p.war_id = ${warId} and p.member_id = ${memberId} and m.disabled_at is null
      and s.alliance_id = ${access.allianceId} and ${attackRunning}
    on conflict (war_id, member_id)
      do update set joined = excluded.joined, answered_at = excluded.answered_at
    returning member_id
  `);
  if (rows.length > 0) {
    // Any answer, even one taken back: the question in their list is no longer news.
    await db().execute(sql`
      update ${notifications} set read_at = now()
      where alliance_id = ${access.allianceId} and kind = 'attack-reminder' and read_at is null
        and split_part(subject, ':', 2) = ${String(warId)}
        and user_id = (select m.user_id from ${allianceMembers} m where m.id = ${memberId})
        and (member_id is null or member_id = ${memberId})
    `);
  }
  revalidatePath("/", "layout");
  return rows.length > 0;
}

/** An officer reminds, now, the players of a battlegroup who did not join. */
export async function remindMissing(input: {
  warId: number;
  battlegroup: number;
}): Promise<{ ok: boolean; message: string }> {
  const parsed = z
    .object({ warId: id, battlegroup: z.number().int().min(1).max(3) })
    .safeParse(input);
  const access = await getAccess();
  if (!parsed.success || !access || !mayPlan(access.role)) {
    return { ok: false, message: "Only officers can send reminders." };
  }
  const { warId, battlegroup } = parsed.data;
  try {
    const count = await remindNow(access.allianceId, warId, battlegroup);
    if (count === 0) {
      return { ok: false, message: "They were reminded a moment ago. Wait a few minutes." };
    }
    revalidatePath("/", "layout");
    return { ok: true, message: `Reminded ${count} ${count === 1 ? "player" : "players"}.` };
  } catch (error) {
    console.error("Attack reminder not sent", error);
    return { ok: false, message: "It could not be sent. Try again." };
  }
}

async function savePreference(values: Partial<typeof reminderPreferences.$inferInsert>) {
  const user = await getSessionUser();
  if (!user) return false;
  await db()
    .insert(reminderPreferences)
    .values({ userId: user.id, ...values })
    .onConflictDoUpdate({ target: reminderPreferences.userId, set: values });
  return true;
}

/** How often the signed-in account is reminded. */
export async function setReminderHours(hours: number): Promise<boolean> {
  const parsed = z.literal(REMINDER_HOURS).safeParse(hours);
  return parsed.success && savePreference({ everyHours: parsed.data });
}

/** The time zone of the signed-in account, so that nobody is reminded at night. */
export async function saveTimeZone(timeZone: string): Promise<boolean> {
  const parsed = z.string().max(64).refine(isTimeZone).safeParse(timeZone);
  return parsed.success && savePreference({ timeZone: parsed.data });
}
