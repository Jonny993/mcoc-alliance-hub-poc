import "server-only";

import {
  allianceMembers,
  alliances,
  notificationMutedAlliances,
  notificationOptOuts,
  notifications,
  users,
  type AllianceAccount,
  type NotificationKind,
} from "@mcoc/db/schema";
import { and, eq, isNull, sql } from "drizzle-orm";
import { after } from "next/server";

import { appOrigin } from "@/features/auth/session";
import { db } from "@/lib/db";

import { acceptedMessage, joinRequestMessage, type Message } from "./messages";
import { sendPushes } from "./push";

interface Outgoing extends Message {
  userId: string;
  /**
   * The player it is for. When the account has several players in the alliance, the title says
   * which, and a tap plays as that player.
   */
  memberId?: number | undefined;
}

/** Notifications older than this are dropped when new ones are written. */
const KEPT_DAYS = 90;

/**
 * Writes a notification in the list of each person who did not opt out of its kind or mute its
 * alliance, and returns
 * what was written. The pushes leave after the response, so nobody waits for them.
 */
export async function notify(
  about: {
    allianceId: number;
    kind: NotificationKind;
    subject: string;
    href: string;
    /** Takes the place of the earlier one about the same subject in the list. */
    replace?: boolean;
    /** How long a push service keeps trying a device that is off. */
    ttlSeconds?: number;
  },
  to: readonly Outgoing[],
): Promise<number> {
  if (to.length === 0) return 0;
  const { allianceId, kind, subject, href, replace = false, ttlSeconds } = about;
  const rows = sql.join(
    to.map(
      ({ userId, memberId, title, body }) =>
        sql`(${userId}, ${memberId ?? null}::int, ${title}, ${body})`,
    ),
    sql`, `,
  );
  const written = await db().execute<{ id: number; user_id: string; title: string; body: string }>(
    sql`
      with incoming(user_id, member_id, title, body) as (values ${rows}),
      old as (
        delete from ${notifications} where created_at < now() - make_interval(days => ${KEPT_DAYS})
          or (${replace}::boolean and alliance_id = ${allianceId} and subject = ${subject}
            and exists (select 1 from incoming i where i.user_id = notifications.user_id
              and i.member_id is not distinct from notifications.member_id))
      )
      insert into ${notifications} (user_id, member_id, alliance_id, kind, subject, title, body, href)
      select i.user_id, i.member_id, ${allianceId}::int, ${kind}, ${subject},
        i.title || coalesce((select ' · ' || p.in_game_name from ${allianceMembers} p
          where p.id = i.member_id and (select count(*) from ${allianceMembers} x
            where x.alliance_id = p.alliance_id and x.user_id = p.user_id
              and x.disabled_at is null) > 1), ''),
        i.body, ${href}
      from incoming i
      where not exists (select 1 from ${notificationOptOuts} o
        where o.user_id = i.user_id and o.kind = ${kind})
        and not exists (select 1 from ${notificationMutedAlliances} q
          where q.user_id = i.user_id and q.alliance_id = ${allianceId}::int)
      returning id, user_id, title, body
    `,
  );
  const origin = await appOrigin();
  after(() =>
    sendPushes(
      written.rows.map((row) => ({
        userId: row.user_id,
        title: row.title,
        body: row.body,
        path: `/notifications/${row.id}`,
        tag: `${allianceId}:${subject}`,
        ...(ttlSeconds === undefined ? {} : { ttlSeconds }),
      })),
      origin,
    ),
  );
  return written.rows.length;
}

/**
 * Who is told about a join request: the officers of the alliance. The hub admins too, but only
 * where no officer has a linked account, so that somebody can still answer it.
 */
async function whoToAsk(allianceId: number): Promise<string[]> {
  const admins = (process.env.HUB_ADMIN_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
  const isAdmin =
    admins.length > 0
      ? sql`(u.email_verified and lower(u.email) in (${sql.join(
          admins.map((email) => sql`${email}`),
          sql`, `,
        )}))`
      : sql`false`;
  const officers = sql`select m.user_id from ${allianceMembers} m
    where m.alliance_id = ${allianceId} and m.user_id is not null
      and m.role = 'officer' and m.disabled_at is null`;
  const rows = await db().execute<{ id: string }>(sql`
    select u.id from ${users} u
    where u.id in (${officers}) or (${isAdmin} and not exists (${officers}))
  `);
  return rows.rows.map((row) => row.id);
}

/** Runs after the response. A notification that fails must not undo what triggered it. */
function later(task: () => Promise<unknown>) {
  after(async () => {
    try {
      await task();
    } catch (error) {
      console.error("Notification not sent", error);
    }
  });
}

const accountSubject = (userId: string) => `account:${userId}`;

/** Somebody accepted a general invite link and now waits to be linked to a player. */
export function notifyJoinRequest(allianceId: number, userId: string) {
  later(async () => {
    const [alliance] = await db()
      .select({ tag: alliances.tag, slug: alliances.slug })
      .from(alliances)
      .where(eq(alliances.id, allianceId))
      .limit(1);
    if (!alliance) return;
    const message = joinRequestMessage(alliance.tag);
    const to = (await whoToAsk(allianceId)).filter((id) => id !== userId);
    await notify(
      {
        allianceId,
        kind: "join-request",
        subject: accountSubject(userId),
        href: `/${alliance.slug}/members?tab=invites`,
      },
      to.map((id) => ({ userId: id, ...message })),
    );
  });
}

/** The request of an account was answered: it is no longer news for the other officers. */
async function settleJoinRequest(allianceId: number, userId: string) {
  await db()
    .update(notifications)
    .set({ readAt: sql`now()` })
    .where(
      and(
        eq(notifications.allianceId, allianceId),
        eq(notifications.subject, accountSubject(userId)),
        eq(notifications.kind, "join-request"),
        isNull(notifications.readAt),
      ),
    );
}

/** An account was linked to a player by somebody else: tells its owner, who was waiting. */
export function notifyAccepted(memberId: number, byUserId: string | null) {
  later(async () => {
    const [player] = await db()
      .select({
        userId: allianceMembers.userId,
        allianceId: allianceMembers.allianceId,
        tag: alliances.tag,
        name: alliances.name,
        slug: alliances.slug,
      })
      .from(allianceMembers)
      .innerJoin(alliances, eq(alliances.id, allianceMembers.allianceId))
      .where(and(eq(allianceMembers.id, memberId), isNull(allianceMembers.disabledAt)))
      .limit(1);
    if (!player?.userId) return;
    const { userId, allianceId, slug } = player;
    await settleJoinRequest(allianceId, userId);
    if (userId === byUserId) return;
    await notify(
      { allianceId, kind: "accepted", subject: `accepted:${userId}`, href: `/${slug}/war` },
      [{ userId, memberId, ...acceptedMessage(player) }],
    );
  });
}

/** An account left the waiting list without becoming a player. */
export function forgetJoinRequest(account: Pick<AllianceAccount, "allianceId" | "userId">) {
  later(() => settleJoinRequest(account.allianceId, account.userId));
}
