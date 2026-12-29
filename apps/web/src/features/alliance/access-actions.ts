"use server";

import {
  allianceAccounts,
  allianceInvites,
  allianceMembers,
  MAX_PLAYERS_PER_ACCOUNT,
} from "@mcoc/db/schema";
import { and, eq, isNull, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { getSessionUser, appOrigin } from "@/features/auth/session";
import {
  createInviteToken,
  DEFAULT_INVITE_DAYS,
  hashInviteToken,
  inviteExpiry,
  inviteLifetimesInDays,
  inviteStatus,
  isInviteTokenShape,
} from "@/features/auth/invite-token";
import { getAccess, getViewer } from "@/features/auth/access";
import { withLineParameter } from "@/features/install/browser";
import {
  forgetJoinRequest,
  notifyAccepted,
  notifyJoinRequest,
} from "@/features/notifications/notify";
import { memberLabel } from "@/features/activity/names";
import { recordChange } from "@/features/activity/record";
import { db } from "@/lib/db";

import type { ActionState } from "./actions";
import { isDisabledIn } from "./disable";
import { canDemote, canManageAlliance, canManageRow, canRemoveAccount } from "./permissions";
import { memberIdSchema } from "./schema";

const DENIED: ActionState = {
  ok: false,
  message: "Only officers and the Admin can change this.",
};
const PROTECTED: ActionState = {
  ok: false,
  message: "You cannot do this to yourself or to an officer someone else appointed. Ask the Admin.",
};
const OFFICER_ROW: ActionState = {
  ok: false,
  message: "Only the Admin or whoever appointed this officer can give the role to an account.",
};
const OWN_ACCOUNT: ActionState = {
  ok: false,
  message: "You cannot add a player to your own account. Ask another officer or the Admin.",
};
const FORM_ERROR: ActionState = { ok: false, message: "Check the fields and try again." };

const DISABLED_MESSAGE =
  "You cannot rejoin an alliance you were removed from. Only the Admin can let you back in.";

export interface InviteState extends ActionState {
  /** The new invite link. Shown once: only a hash of the token is stored. */
  url?: string | undefined;
}

const inviteInputSchema = z.object({
  days: z.coerce
    .number()
    .refine((value) => (inviteLifetimesInDays as readonly number[]).includes(value))
    .default(DEFAULT_INVITE_DAYS),
  memberId: memberIdSchema.optional(),
});

/** Creates an invite link. The link is returned once; the database keeps only its hash. */
export async function createInvite(
  _previous: InviteState,
  formData: FormData,
): Promise<InviteState> {
  const parsed = inviteInputSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return FORM_ERROR;
  const access = await getAccess();
  if (!access) return { ok: false, message: "Choose an alliance first." };
  if (!(await canManageAlliance(access.allianceId))) return DENIED;
  const { memberId } = parsed.data;
  if (memberId !== undefined) {
    const [member] = await db()
      .select({ userId: allianceMembers.userId })
      .from(allianceMembers)
      .where(
        and(
          eq(allianceMembers.id, memberId),
          eq(allianceMembers.allianceId, access.allianceId),
          isNull(allianceMembers.disabledAt),
        ),
      )
      .limit(1);
    if (!member) return FORM_ERROR;
    // Whoever accepts the link gets the role of the player.
    if (!(await canDemote(memberId))) return OFFICER_ROW;
    if (member.userId) return { ok: false, message: "This player already has an account." };
    // Only the newest link of a player works.
    await db()
      .update(allianceInvites)
      .set({ revokedAt: sql`now()` })
      .where(and(eq(allianceInvites.memberId, memberId), isNull(allianceInvites.revokedAt)));
  }
  const token = createInviteToken();
  await db()
    .insert(allianceInvites)
    .values({
      allianceId: access.allianceId,
      memberId: memberId ?? null,
      tokenHash: hashInviteToken(token),
      createdByUserId: (await getSessionUser())?.id ?? null,
      expiresAt: inviteExpiry(parsed.data.days),
    });
  await recordChange(
    "members",
    `Created an invite${memberId ? ` for ${await memberLabel(memberId)}` : ""}`,
  );
  revalidatePath("/", "layout");
  // LINE opens a link with this parameter in the phone's browser instead of its own.
  const url = withLineParameter(`${await appOrigin()}/invite/${token}`);
  return { ok: true, url, savedAt: Date.now() };
}

/** Revokes an invite: the link stops working at once. People who already joined stay. */
export async function revokeInvite(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const id = memberIdSchema.safeParse(formData.get("inviteId"));
  if (!id.success) return FORM_ERROR;
  if (!(await canManageRow("invite", id.data))) return DENIED;
  await db()
    .update(allianceInvites)
    .set({ revokedAt: sql`now()` })
    .where(and(eq(allianceInvites.id, id.data), isNull(allianceInvites.revokedAt)));
  await recordChange("members", "Revoked an invite");
  revalidatePath("/", "layout");
  return { ok: true, savedAt: Date.now() };
}

/**
 * Accepts an invite for the signed-in user: they join the alliance of a valid link. Anything else
 * (no account, unknown, expired or revoked link) is refused; an alliance that was deleted takes
 * its invites with it.
 */
export async function acceptInvite(token: string): Promise<ActionState> {
  const user = await getSessionUser();
  if (!user) return { ok: false, message: "Sign in to join." };
  if (!isInviteTokenShape(token)) return { ok: false, message: "This invite link is not valid." };
  const [invite] = await db()
    .select()
    .from(allianceInvites)
    .where(eq(allianceInvites.tokenHash, hashInviteToken(token)))
    .limit(1);
  if (!invite) return { ok: false, message: "This invite link is not valid." };
  const status = inviteStatus(invite);
  if (status !== "valid") {
    return {
      ok: false,
      message: `This invite link has ${status === "expired" ? "expired" : "been revoked"}.`,
    };
  }
  // Someone who was removed cannot walk back in: only the hub admin re-enables them.
  if (await isDisabledIn(invite.allianceId, user.id)) {
    return { ok: false, message: DISABLED_MESSAGE };
  }
  // A player link also links the account to that player, checked in the statement.
  if (invite.memberId !== null) {
    const linked = await db().execute(sql`
      update ${allianceMembers} as m set user_id = ${user.id}, updated_at = now()
      where m.id = ${invite.memberId} and m.disabled_at is null
        and (m.user_id = ${user.id} or (m.user_id is null and not exists (
          select 1 from ${allianceMembers} o
          where o.alliance_id = m.alliance_id and o.user_id = ${user.id})))
      returning m.id
    `);
    if (linked.rows.length === 0) {
      return {
        ok: false,
        message:
          "This link was already used, or your account is linked to another player. Ask the admin.",
      };
    }
  }
  const joined = await db()
    .insert(allianceAccounts)
    .values({ allianceId: invite.allianceId, userId: user.id, inviteId: invite.id })
    .onConflictDoNothing()
    .returning({ id: allianceAccounts.id });
  // Only the first time, and only when somebody has to link them.
  if (joined.length > 0 && invite.memberId === null) {
    notifyJoinRequest(invite.allianceId, user.id);
  }
  if (joined.length > 0) {
    const who = invite.memberId === null ? "an invite link" : await memberLabel(invite.memberId);
    await recordChange("members", `Accepted an invite (${who})`, invite.allianceId);
  }
  redirect("/dashboard");
}

/** Links a signed-in account of the alliance to the member row of the same person. */
export async function linkAccount(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const accountId = memberIdSchema.safeParse(formData.get("accountId"));
  const memberId = memberIdSchema.safeParse(formData.get("memberId"));
  if (!accountId.success || !memberId.success) return FORM_ERROR;
  // The statement below keeps the account in the same alliance as the player.
  if (!(await canManageRow("member", memberId.data))) return DENIED;
  if (!(await canDemote(memberId.data))) return OFFICER_ROW;
  // Same alliance on both sides, and neither side already linked, checked in the statement.
  const linked = await db().execute(sql`
    update ${allianceMembers} as m set user_id = a.user_id, updated_at = now()
    from ${allianceAccounts} as a
    where a.id = ${accountId.data} and m.id = ${memberId.data}
      and a.alliance_id = m.alliance_id and m.user_id is null and m.disabled_at is null
      and not exists (select 1 from ${allianceMembers} o
                      where o.alliance_id = a.alliance_id and o.user_id = a.user_id)
    returning m.id
  `);
  if (linked.rows.length === 0) {
    return { ok: false, message: "Could not link: the account or the member is already linked." };
  }
  notifyAccepted(memberId.data, (await getViewer()).userId);
  await recordChange("members", `Linked an account to ${await memberLabel(memberId.data)}`);
  revalidatePath("/", "layout");
  return { ok: true, savedAt: Date.now() };
}

/**
 * Says that a player belongs to the same person as another one who has an account: the account
 * then plays both. Only an officer or the Admin does it, never for their own account, and an
 * account has at most `MAX_PLAYERS_PER_ACCOUNT` players in an alliance.
 */
export async function linkSamePerson(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const memberId = memberIdSchema.safeParse(formData.get("memberId"));
  const otherId = memberIdSchema.safeParse(formData.get("otherId"));
  if (!memberId.success || !otherId.success || memberId.data === otherId.data) return FORM_ERROR;
  if (!(await canManageRow("member", memberId.data))) return DENIED;
  // An officer row gives its rights to the account: same rule as any other way of linking it.
  if (!(await canDemote(memberId.data))) return OFFICER_ROW;
  const [other] = await db()
    .select({ userId: allianceMembers.userId })
    .from(allianceMembers)
    .where(eq(allianceMembers.id, otherId.data))
    .limit(1);
  if (!other?.userId) return FORM_ERROR;
  const viewer = await getViewer();
  if (!viewer.hubAdmin && viewer.userId === other.userId) return OWN_ACCOUNT;
  // Same alliance, both active, the first one free and room for one more: checked in the statement.
  const linked = await db().execute(sql`
    update ${allianceMembers} as m set user_id = o.user_id, updated_at = now()
    from ${allianceMembers} as o
    where m.id = ${memberId.data} and o.id = ${otherId.data} and o.user_id is not null
      and o.alliance_id = m.alliance_id and m.user_id is null
      and m.disabled_at is null and o.disabled_at is null
      and (select count(*) from ${allianceMembers} x
           where x.alliance_id = m.alliance_id and x.user_id = o.user_id
             and x.disabled_at is null) < ${MAX_PLAYERS_PER_ACCOUNT}
    returning m.id
  `);
  if (linked.rows.length === 0) {
    return {
      ok: false,
      message: `Could not link: an account has at most ${MAX_PLAYERS_PER_ACCOUNT} players per alliance, and this player must have no account yet.`,
    };
  }
  notifyAccepted(memberId.data, viewer.userId);
  await recordChange(
    "members",
    `Linked ${await memberLabel(memberId.data)} to the account of ${await memberLabel(otherId.data)}`,
  );
  revalidatePath("/", "layout");
  return { ok: true, savedAt: Date.now() };
}

/** Links the hub admin's own account to the player they say they are. */
export async function claimPlayer(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const memberId = memberIdSchema.safeParse(formData.get("memberId"));
  if (!memberId.success) return FORM_ERROR;
  const viewer = await getViewer();
  if (!viewer.hubAdmin || !viewer.userId) {
    return { ok: false, message: "Only the Admin can do this. Ask for an invite link." };
  }
  const access = await getAccess();
  if (!access) return { ok: false, message: "Choose an alliance first." };
  // Free player of this alliance and an account with no player yet, checked in the statement.
  const linked = await db().execute(sql`
    update ${allianceMembers} as m set user_id = ${viewer.userId}, updated_at = now()
    where m.id = ${memberId.data} and m.alliance_id = ${access.allianceId} and m.user_id is null
      and m.disabled_at is null
      and not exists (select 1 from ${allianceMembers} o
                      where o.alliance_id = m.alliance_id and o.user_id = ${viewer.userId})
    returning m.id
  `);
  if (linked.rows.length === 0) {
    return { ok: false, message: "Could not link: you or this player are already linked." };
  }
  await db()
    .insert(allianceAccounts)
    .values({ allianceId: access.allianceId, userId: viewer.userId })
    .onConflictDoNothing();
  // A pending link for this player has nothing left to do.
  await db()
    .update(allianceInvites)
    .set({ revokedAt: sql`now()` })
    .where(and(eq(allianceInvites.memberId, memberId.data), isNull(allianceInvites.revokedAt)));
  await recordChange("members", `Claimed the player ${await memberLabel(memberId.data)}`);
  revalidatePath("/", "layout");
  return { ok: true, savedAt: Date.now() };
}

/** Removes the link between an account and a member. Both stay. */
export async function unlinkMember(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const memberId = memberIdSchema.safeParse(formData.get("memberId"));
  if (!memberId.success) return FORM_ERROR;
  if (!(await canManageRow("member", memberId.data))) return DENIED;
  if (!(await canDemote(memberId.data))) return PROTECTED;
  await db()
    .update(allianceMembers)
    .set({ userId: null, updatedAt: sql`now()` })
    .where(eq(allianceMembers.id, memberId.data));
  await recordChange("members", `Unlinked the account of ${await memberLabel(memberId.data)}`);
  revalidatePath("/", "layout");
  return { ok: true, savedAt: Date.now() };
}

/** Removes an account from the alliance (it needs a new invite to come back). */
export async function removeAccount(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const accountId = memberIdSchema.safeParse(formData.get("accountId"));
  if (!accountId.success) return FORM_ERROR;
  if (!(await canManageRow("account", accountId.data))) return DENIED;
  if (!(await canRemoveAccount(accountId.data))) return PROTECTED;
  const gone = await db().execute<{ alliance_id: number; user_id: string }>(sql`
    with gone as (delete from ${allianceAccounts} where id = ${accountId.data} returning alliance_id, user_id),
    unlinked as (
      update ${allianceMembers} m set user_id = null, updated_at = now()
      from gone where m.alliance_id = gone.alliance_id and m.user_id = gone.user_id
    )
    select alliance_id, user_id from gone
  `);
  const [account] = gone.rows;
  if (account) forgetJoinRequest({ allianceId: account.alliance_id, userId: account.user_id });
  await recordChange("members", "Removed an account");
  revalidatePath("/", "layout");
  return { ok: true, savedAt: Date.now() };
}
