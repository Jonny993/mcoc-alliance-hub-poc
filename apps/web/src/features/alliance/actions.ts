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

import { checkImportLimits, parseMembersCsv } from "./csv";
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

const LAST_ADMIN = "The only admin cannot be removed or demoted. Make someone else admin first.";

/**
 * SQL condition: the change does not take away the alliance's last admin. `newRole` is the role
 * the member will have after the change (null when the member is deleted).
 */
function notLastAdmin(memberId: number, newRole: string | null) {
  return sql`(
    ${newRole}::text = 'admin'
    or (select role from ${allianceMembers} where id = ${memberId}) <> 'admin'
    or (select count(*) from ${allianceMembers}
        where role = 'admin'
          and alliance_id = (select alliance_id from ${allianceMembers} where id = ${memberId})) > 1
  )`;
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

/** Renames the alliance. */
export async function renameAlliance(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  if (!canManageAlliance()) return READ_ONLY;
  const parsed = allianceInputSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return firstIssue(parsed.error);
  const id = memberIdSchema.safeParse(formData.get("allianceId"));
  if (!id.success) return FORM_ERROR;
  try {
    await db()
      .update(alliances)
      .set({ name: parsed.data.name, updatedAt: sql`now()` })
      .where(eq(alliances.id, id.data));
  } catch (error) {
    if (isUniqueViolation(error)) return { ok: false, message: "That name is already taken." };
    throw error;
  }
  revalidatePath("/admin");
  return { ok: true, savedAt: Date.now() };
}

/**
 * Deletes the alliance with its members. Anything that belongs to an alliance (for example war
 * plans, once they reference one) must use `on delete cascade` so it goes away with it.
 */
export async function deleteAlliance(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  if (!canManageAlliance()) return READ_ONLY;
  const id = memberIdSchema.safeParse(formData.get("allianceId"));
  if (!id.success) return FORM_ERROR;
  await db().delete(alliances).where(eq(alliances.id, id.data));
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

/**
 * Edits a member. Moving to a full battlegroup is refused, unless `swapWith` names a member of
 * that battlegroup: the two then trade places in one statement.
 */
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
  const swapValue = formData.get("swapWith");
  const swap = swapValue ? memberIdSchema.safeParse(swapValue) : undefined;
  if (swap && (!swap.success || swap.data === id.data)) return FORM_ERROR;

  let updated;
  try {
    updated = swap?.success
      ? await db().execute(sql`
          update ${allianceMembers} as m
          set battlegroup = case when m.id = ${id.data} then ${battlegroup}::smallint
                else (select battlegroup from ${allianceMembers} where id = ${id.data}) end,
              in_game_name = case when m.id = ${id.data} then ${inGameName} else m.in_game_name end,
              telegram_name = case when m.id = ${id.data} then ${telegramName ?? null}::text else m.telegram_name end,
              role = case when m.id = ${id.data} then ${role}::member_role else m.role end,
              updated_at = now()
          where m.id in (${id.data}, ${swap.data})
            and (select battlegroup from ${allianceMembers} where id = ${swap.data}) = ${battlegroup}
            and (select battlegroup from ${allianceMembers} where id = ${id.data}) <> ${battlegroup}
            and (select alliance_id from ${allianceMembers} where id = ${id.data})
              = (select alliance_id from ${allianceMembers} where id = ${swap.data})
            and ${notLastAdmin(id.data, role)}
          returning m.id
        `)
      : await db().execute(sql`
          update ${allianceMembers} as m
          set in_game_name = ${inGameName}, telegram_name = ${telegramName ?? null},
              battlegroup = ${battlegroup}::smallint, role = ${role}::member_role, updated_at = now()
          where m.id = ${id.data}
            and (
              m.battlegroup = ${battlegroup}
              or (select count(*) from ${allianceMembers} o
                  where o.alliance_id = m.alliance_id and o.battlegroup = ${battlegroup}) < ${MEMBERS_PER_BATTLEGROUP}
            )
            and ${notLastAdmin(id.data, role)}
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
      message: swap
        ? "Could not swap: the members changed in the meantime. Reload and try again."
        : `Battlegroup ${battlegroup} is full (${MEMBERS_PER_BATTLEGROUP} members), this member no longer exists, or ${inGameName} is the only admin and cannot be demoted.`,
    };
  }
  revalidatePath("/admin");
  return { ok: true, message: `${inGameName} saved.`, savedAt: Date.now() };
}

/** Removes a member from the alliance. The only admin cannot be removed. */
export async function removeMember(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  if (!canManageAlliance()) return READ_ONLY;
  const id = memberIdSchema.safeParse(formData.get("memberId"));
  if (!id.success) return FORM_ERROR;
  const removed = await db().execute(sql`
    delete from ${allianceMembers}
    where id = ${id.data} and ${notLastAdmin(id.data, null)}
    returning id
  `);
  if (removed.rows.length === 0) {
    return { ok: false, message: LAST_ADMIN };
  }
  revalidatePath("/admin");
  return { ok: true, savedAt: Date.now() };
}

/** Changes only the role of a member (the quick "make officer" button). */
export async function setMemberRole(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  if (!canManageAlliance()) return READ_ONLY;
  const id = memberIdSchema.safeParse(formData.get("memberId"));
  const role = memberInputSchema.shape.role.safeParse(formData.get("role"));
  if (!id.success || !role.success) return FORM_ERROR;
  const updated = await db().execute(sql`
    update ${allianceMembers}
    set role = ${role.data}::member_role, updated_at = now()
    where id = ${id.data} and ${notLastAdmin(id.data, role.data)}
    returning id
  `);
  if (updated.rows.length === 0) return { ok: false, message: LAST_ADMIN };
  revalidatePath("/admin");
  return { ok: true, savedAt: Date.now() };
}

const MAX_IMPORT_BYTES = 100_000;

/**
 * Imports members from a CSV file (same columns as the template). All or nothing: any invalid
 * row, duplicate name or limit problem imports nobody, and the message lists what to fix.
 */
export async function importMembers(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  if (!canManageAlliance()) return READ_ONLY;
  const allianceId = memberIdSchema.safeParse(formData.get("allianceId"));
  const file = formData.get("file");
  if (!allianceId.success) return FORM_ERROR;
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, message: "Choose a CSV file first." };
  }
  if (file.size > MAX_IMPORT_BYTES) return { ok: false, message: "The file is too big." };

  const { members, issues } = parseMembersCsv(await file.text());
  if (issues.length > 0) return { ok: false, message: formatIssues(issues) };

  const existing = await db()
    .select({ battlegroup: allianceMembers.battlegroup, inGameName: allianceMembers.inGameName })
    .from(allianceMembers)
    .where(eq(allianceMembers.allianceId, allianceId.data));
  const taken = new Set(existing.map((member) => member.inGameName.toLowerCase()));
  const duplicates = members.filter((member) => taken.has(member.inGameName.toLowerCase()));
  const problems = [
    ...duplicates.map((member) => `${member.inGameName} is already in the alliance.`),
    ...checkImportLimits(existing, members),
  ];
  if (problems.length > 0) return { ok: false, message: problems.join("\n") };

  // The checks above are repeated inside the statement so concurrent writes cannot go over.
  const rows = sql.join(
    members.map(
      (member) =>
        sql`(${member.inGameName}, ${member.telegramName ?? null}::text, ${member.battlegroup}::smallint, ${member.role}::member_role)`,
    ),
    sql`, `,
  );
  let inserted;
  try {
    inserted = await db().execute(sql`
      with incoming(in_game_name, telegram_name, battlegroup, role) as (values ${rows})
      insert into ${allianceMembers} (alliance_id, in_game_name, telegram_name, battlegroup, role)
      select ${allianceId.data}, in_game_name, telegram_name, battlegroup, role from incoming
      where (select count(*) from ${allianceMembers} where alliance_id = ${allianceId.data})
              + (select count(*) from incoming) <= ${MAX_ALLIANCE_MEMBERS}
        and not exists (
          select 1 from (select battlegroup, count(*) as added from incoming group by battlegroup) g
          where g.added + (select count(*) from ${allianceMembers}
                where alliance_id = ${allianceId.data} and battlegroup = g.battlegroup) > ${MEMBERS_PER_BATTLEGROUP})
      returning id
    `);
  } catch (error) {
    if (isUniqueViolation(error))
      return { ok: false, message: "A name in the file is already taken." };
    throw error;
  }
  if (inserted.rows.length === 0) {
    return { ok: false, message: "The alliance changed in the meantime. Reload and try again." };
  }
  revalidatePath("/admin");
  return { ok: true, message: `Imported ${inserted.rows.length} members.`, savedAt: Date.now() };
}

function formatIssues(issues: { line: number; message: string }[]): string {
  const shown = issues.slice(0, 8).map((issue) => `Line ${issue.line}: ${issue.message}`);
  if (issues.length > shown.length) shown.push(`…and ${issues.length - shown.length} more.`);
  return shown.join("\n");
}
