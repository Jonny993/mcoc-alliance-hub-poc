"use server";

import {
  allianceMembers,
  alliances,
  MAX_ALLIANCE_MEMBERS,
  MEMBERS_PER_BATTLEGROUP,
} from "@mcoc/db/schema";
import { eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import { db } from "@/lib/db";

import { canManageAlliance } from "./permissions";
import { allianceInputSchema, memberIdSchema, memberInputSchema } from "./schema";

export interface ActionState {
  ok: boolean;
  message?: string | undefined;
  /** Bumped on every successful save, so a form can react to it. */
  savedAt?: number | undefined;
}

const READ_ONLY: ActionState = {
  ok: false,
  message: "The alliance is read-only here until accounts arrive.",
};

const FORM_ERROR: ActionState = { ok: false, message: "Check the fields and try again." };

function isUniqueViolation(error: unknown): boolean {
  for (let current = error; current instanceof Error; current = current.cause) {
    if ((current as { code?: unknown }).code === "23505") return true;
  }
  return false;
}

function firstIssue(error: { issues: { message: string }[] }): ActionState {
  return { ok: false, message: error.issues[0]?.message ?? FORM_ERROR.message };
}

/** Creates the alliance (only one for now) with the given name. */
export async function createAlliance(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  if (!canManageAlliance()) return READ_ONLY;
  const parsed = allianceInputSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return firstIssue(parsed.error);
  try {
    // One alliance for now: the insert is skipped when one exists.
    const created = await db().execute(sql`
      insert into ${alliances} (name)
      select ${parsed.data.name} where not exists (select 1 from ${alliances})
      returning id
    `);
    if (created.rows.length === 0) return { ok: false, message: "An alliance already exists." };
  } catch (error) {
    if (isUniqueViolation(error)) return { ok: false, message: "That name is already taken." };
    throw error;
  }
  revalidatePath("/admin");
  return { ok: true, savedAt: Date.now() };
}

/**
 * Adds a member. The limits (30 in the alliance, 10 per battlegroup) are part of the insert
 * statement, so two concurrent requests cannot go over them (the HTTP driver has no transactions).
 */
export async function addMember(_previous: ActionState, formData: FormData): Promise<ActionState> {
  if (!canManageAlliance()) return READ_ONLY;
  const parsed = memberInputSchema.safeParse(Object.fromEntries(formData));
  const allianceId = memberIdSchema.safeParse(formData.get("allianceId"));
  if (!parsed.success) return firstIssue(parsed.error);
  if (!allianceId.success) return FORM_ERROR;
  const { inGameName, telegramName, battlegroup, role } = parsed.data;

  let inserted;
  try {
    inserted = await db().execute(sql`
      insert into ${allianceMembers} (alliance_id, in_game_name, telegram_name, battlegroup, role)
      select ${allianceId.data}, ${inGameName}, ${telegramName ?? null}, ${battlegroup}::smallint, ${role}::member_role
      where (select count(*) from ${allianceMembers} where alliance_id = ${allianceId.data}) < ${MAX_ALLIANCE_MEMBERS}
        and (select count(*) from ${allianceMembers} where alliance_id = ${allianceId.data} and battlegroup = ${battlegroup}) < ${MEMBERS_PER_BATTLEGROUP}
      returning id
    `);
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { ok: false, message: `${inGameName} is already in the alliance.` };
    }
    throw error;
  }
  if (inserted.rows.length === 0) {
    return {
      ok: false,
      message: `Battlegroup ${battlegroup} is full (${MEMBERS_PER_BATTLEGROUP} members) or the alliance has ${MAX_ALLIANCE_MEMBERS}.`,
    };
  }
  revalidatePath("/admin");
  return { ok: true, message: `${inGameName} added.`, savedAt: Date.now() };
}

/** Edits a member; moving to a full battlegroup is refused. */
export async function updateMember(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  if (!canManageAlliance()) return READ_ONLY;
  const parsed = memberInputSchema.safeParse(Object.fromEntries(formData));
  const id = memberIdSchema.safeParse(formData.get("memberId"));
  if (!parsed.success) return firstIssue(parsed.error);
  if (!id.success) return FORM_ERROR;
  const { inGameName, telegramName, battlegroup, role } = parsed.data;

  let updated;
  try {
    updated = await db().execute(sql`
      update ${allianceMembers} as m
      set in_game_name = ${inGameName}, telegram_name = ${telegramName ?? null},
          battlegroup = ${battlegroup}::smallint, role = ${role}::member_role, updated_at = now()
      where m.id = ${id.data}
        and (
          m.battlegroup = ${battlegroup}
          or (select count(*) from ${allianceMembers} o
              where o.alliance_id = m.alliance_id and o.battlegroup = ${battlegroup}) < ${MEMBERS_PER_BATTLEGROUP}
        )
      returning m.id
    `);
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { ok: false, message: `${inGameName} is already in the alliance.` };
    }
    throw error;
  }
  if (updated.rows.length === 0) {
    return {
      ok: false,
      message: `Battlegroup ${battlegroup} is full (${MEMBERS_PER_BATTLEGROUP} members), or this member no longer exists.`,
    };
  }
  revalidatePath("/admin");
  return { ok: true, message: `${inGameName} saved.`, savedAt: Date.now() };
}

/** Removes a member from the alliance. */
export async function removeMember(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  if (!canManageAlliance()) return READ_ONLY;
  const id = memberIdSchema.safeParse(formData.get("memberId"));
  if (!id.success) return FORM_ERROR;
  await db().delete(allianceMembers).where(eq(allianceMembers.id, id.data));
  revalidatePath("/admin");
  return { ok: true, savedAt: Date.now() };
}
