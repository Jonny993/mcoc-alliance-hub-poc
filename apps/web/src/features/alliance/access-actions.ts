"use server";

import { allianceAccounts, allianceInvites, allianceMembers, alliances } from "@mcoc/db/schema";
import { and, asc, eq, isNull, sql } from "drizzle-orm";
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
import { db } from "@/lib/db";

import type { ActionState } from "./actions";
import { getAdminAccess, canManageAlliance } from "./permissions";
import { memberIdSchema } from "./schema";

const DENIED: ActionState = { ok: false, message: "Only the alliance admin can change this." };
const FORM_ERROR: ActionState = { ok: false, message: "Check the fields and try again." };

export interface InviteState extends ActionState {
  /** The new invite link. Shown once: only a hash of the token is stored. */
  url?: string | undefined;
}

async function currentAlliance() {
  const [alliance] = await db().select().from(alliances).orderBy(asc(alliances.id)).limit(1);
  return alliance;
}

/** Makes the signed-in user the admin of the alliance, when it has none (created before accounts). */
export async function claimAlliance(): Promise<ActionState> {
  const access = await getAdminAccess();
  const user = await getSessionUser();
  if (!user || !access.canCreate) return { ok: false, message: "Sign in to claim the alliance." };
  const claimed = await db().execute(sql`
    update ${alliances} set owner_user_id = ${user.id}, updated_at = now()
    where owner_user_id is null returning id
  `);
  if (claimed.rows.length === 0)
    return { ok: false, message: "The alliance already has an admin." };
  revalidatePath("/admin");
  return { ok: true, savedAt: Date.now() };
}

const inviteInputSchema = z.object({
  days: z.coerce
    .number()
    .refine((value) => (inviteLifetimesInDays as readonly number[]).includes(value))
    .default(DEFAULT_INVITE_DAYS),
});

/** Creates an invite link. The link is returned once; the database keeps only its hash. */
export async function createInvite(
  _previous: InviteState,
  formData: FormData,
): Promise<InviteState> {
  if (!(await canManageAlliance())) return DENIED;
  const parsed = inviteInputSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return FORM_ERROR;
  const alliance = await currentAlliance();
  if (!alliance) return { ok: false, message: "Create the alliance first." };
  const token = createInviteToken();
  await db()
    .insert(allianceInvites)
    .values({
      allianceId: alliance.id,
      tokenHash: hashInviteToken(token),
      createdByUserId: (await getSessionUser())?.id ?? null,
      expiresAt: inviteExpiry(parsed.data.days),
    });
  revalidatePath("/admin");
  return { ok: true, url: `${await appOrigin()}/invite/${token}`, savedAt: Date.now() };
}

/** Revokes an invite: the link stops working at once. People who already joined stay. */
export async function revokeInvite(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  if (!(await canManageAlliance())) return DENIED;
  const id = memberIdSchema.safeParse(formData.get("inviteId"));
  if (!id.success) return FORM_ERROR;
  await db()
    .update(allianceInvites)
    .set({ revokedAt: sql`now()` })
    .where(and(eq(allianceInvites.id, id.data), isNull(allianceInvites.revokedAt)));
  revalidatePath("/admin");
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
  const joined = await db()
    .insert(allianceAccounts)
    .values({ allianceId: invite.allianceId, userId: user.id, inviteId: invite.id })
    .onConflictDoNothing()
    .returning({ id: allianceAccounts.id });
  if (joined.length === 0) {
    const [existing] = await db()
      .select({ allianceId: allianceAccounts.allianceId })
      .from(allianceAccounts)
      .where(eq(allianceAccounts.userId, user.id))
      .limit(1);
    if (existing?.allianceId !== invite.allianceId) {
      return { ok: false, message: "This account already belongs to another alliance." };
    }
  }
  redirect("/");
}

/** Links a signed-in account of the alliance to the member row of the same person. */
export async function linkAccount(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  if (!(await canManageAlliance())) return DENIED;
  const accountId = memberIdSchema.safeParse(formData.get("accountId"));
  const memberId = memberIdSchema.safeParse(formData.get("memberId"));
  if (!accountId.success || !memberId.success) return FORM_ERROR;
  // Same alliance on both sides, and neither side already linked, checked in the statement.
  const linked = await db().execute(sql`
    update ${allianceMembers} as m set user_id = a.user_id, updated_at = now()
    from ${allianceAccounts} as a
    where a.id = ${accountId.data} and m.id = ${memberId.data}
      and a.alliance_id = m.alliance_id and m.user_id is null
      and not exists (select 1 from ${allianceMembers} o
                      where o.alliance_id = a.alliance_id and o.user_id = a.user_id)
    returning m.id
  `);
  if (linked.rows.length === 0) {
    return { ok: false, message: "Could not link: the account or the member is already linked." };
  }
  revalidatePath("/admin");
  return { ok: true, savedAt: Date.now() };
}

/** Removes the link between an account and a member. Both stay. */
export async function unlinkMember(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  if (!(await canManageAlliance())) return DENIED;
  const memberId = memberIdSchema.safeParse(formData.get("memberId"));
  if (!memberId.success) return FORM_ERROR;
  await db()
    .update(allianceMembers)
    .set({ userId: null, updatedAt: sql`now()` })
    .where(eq(allianceMembers.id, memberId.data));
  revalidatePath("/admin");
  return { ok: true, savedAt: Date.now() };
}

/** Removes an account from the alliance (it needs a new invite to come back). */
export async function removeAccount(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  if (!(await canManageAlliance())) return DENIED;
  const accountId = memberIdSchema.safeParse(formData.get("accountId"));
  if (!accountId.success) return FORM_ERROR;
  await db().execute(sql`
    with gone as (delete from ${allianceAccounts} where id = ${accountId.data} returning alliance_id, user_id)
    update ${allianceMembers} m set user_id = null, updated_at = now()
    from gone where m.alliance_id = gone.alliance_id and m.user_id = gone.user_id
  `);
  revalidatePath("/admin");
  return { ok: true, savedAt: Date.now() };
}
