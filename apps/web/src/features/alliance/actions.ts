"use server";

import {
  allianceAccounts,
  allianceInvites,
  allianceMembers,
  alliances,
  MAX_ALLIANCE_MEMBERS,
  MEMBERS_PER_BATTLEGROUP,
} from "@mcoc/db/schema";
import { and, eq, isNotNull, isNull, sql } from "drizzle-orm";
import type { Route } from "next";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { notifyAccepted } from "@/features/notifications/notify";
import { allianceLabel, memberLabel } from "@/features/activity/names";
import { recordChange } from "@/features/activity/record";
import { db } from "@/lib/db";

import { archiveAlliance, unarchiveAlliance } from "./archive";
import { copyPlayers, getCopyTargets, getRosterSizes } from "./copy";
import { checkImportLimits, parseMembersCsv } from "./csv";
import { getAccess, getMyAlliances, getViewer } from "@/features/auth/access";
import { disableMember, reenableMember } from "./disable";
import { canDemote, canManageAlliance, canManageRow, isHubAdmin } from "./permissions";
import { allianceInputSchema, memberIdSchema, memberInputSchema } from "./schema";
import { toSlug } from "./slug";

export interface ActionState {
  ok: boolean;
  message?: string | undefined;
  /** Bumped on every successful save, so a form can react to it. */
  savedAt?: number | undefined;
}

const READ_ONLY: ActionState = {
  ok: false,
  message: "Only officers and the hub admin can change this.",
};

const PROTECTED: ActionState = {
  ok: false,
  message:
    "You cannot do this to yourself or to an officer someone else appointed. Ask the hub admin.",
};

/** A deleted alliance keeps its name and tag, so that it can be restored. */
const TAKEN = "That name or tag is already taken, possibly by a deleted alliance.";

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

/** Creates an alliance and enters it. */
export async function createAlliance(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  if (!(await isHubAdmin())) return READ_ONLY;
  const parsed = allianceInputSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return firstIssue(parsed.error);
  try {
    await db()
      .insert(alliances)
      .values({ ...parsed.data, slug: toSlug(parsed.data.tag) });
  } catch (error) {
    if (isUniqueViolation(error)) return { ok: false, message: TAKEN };
    throw error;
  }
  await recordChange("admin", `Created alliance ${parsed.data.tag}`);
  revalidatePath("/", "layout");
  return { ok: true, savedAt: Date.now() };
}

/** Renames the alliance. */
export async function renameAlliance(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = allianceInputSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return firstIssue(parsed.error);
  const id = memberIdSchema.safeParse(formData.get("allianceId"));
  if (!id.success) return FORM_ERROR;
  if (!(await isHubAdmin())) return READ_ONLY;
  const slug = toSlug(parsed.data.tag);
  const current = await getAccess();
  try {
    await db()
      .update(alliances)
      .set({ ...parsed.data, slug, updatedAt: sql`now()` })
      .where(eq(alliances.id, id.data));
  } catch (error) {
    if (isUniqueViolation(error)) return { ok: false, message: TAKEN };
    throw error;
  }
  await recordChange("admin", `Renamed alliance to ${parsed.data.tag}`);
  revalidatePath("/", "layout");
  // A new tag changes the address of the alliance: go to the new one.
  if (current?.allianceId === id.data && current.slug !== slug) {
    redirect(`/${slug}/admin` as Route);
  }
  return { ok: true, savedAt: Date.now() };
}

/**
 * Deletes an alliance: it is archived with its members, and nothing is erased (see
 * `archiveAlliance`). The hub admin can restore it from My alliances.
 */
export async function deleteAlliance(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const viewer = await getViewer();
  if (!viewer.hubAdmin) return READ_ONLY;
  const id = memberIdSchema.safeParse(formData.get("allianceId"));
  if (!id.success) return FORM_ERROR;
  if (!(await archiveAlliance(id.data, viewer.userId))) {
    return { ok: false, message: "This alliance was already deleted." };
  }
  await recordChange("admin", `Deleted alliance ${await allianceLabel(id.data)}`);
  revalidatePath("/", "layout");
  // Its address is gone.
  redirect("/dashboard" as Route);
}

/** Brings a deleted alliance back. */
export async function restoreAlliance(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  if (!(await isHubAdmin())) return READ_ONLY;
  const id = memberIdSchema.safeParse(formData.get("allianceId"));
  if (!id.success) return FORM_ERROR;
  if (!(await unarchiveAlliance(id.data))) {
    return { ok: false, message: "This alliance was already restored." };
  }
  await recordChange("admin", `Restored alliance ${await allianceLabel(id.data)}`);
  revalidatePath("/", "layout");
  return { ok: true, savedAt: Date.now() };
}

/**
 * Adds a member. The limits (30 in the alliance, 10 per battlegroup) are part of the insert
 * statement, so two concurrent requests cannot go over them (the HTTP driver has no transactions).
 */
export async function addMember(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = memberInputSchema.safeParse(Object.fromEntries(formData));
  const allianceId = memberIdSchema.safeParse(formData.get("allianceId"));
  if (!parsed.success) return firstIssue(parsed.error);
  if (!allianceId.success) return FORM_ERROR;
  if (!(await canManageAlliance(allianceId.data))) return READ_ONLY;
  const { inGameName, battlegroup, role } = parsed.data;
  // Optional: the new member is the player of an account that joined and has no entry yet.
  const accountId = formData.has("accountId")
    ? memberIdSchema.safeParse(formData.get("accountId"))
    : null;
  if (accountId && !accountId.success) return FORM_ERROR;
  const userId = accountId
    ? sql`(select a.user_id from ${allianceAccounts} as a
        where a.id = ${accountId.data} and a.alliance_id = ${allianceId.data}
          and not exists (select 1 from ${allianceMembers} o
                          where o.alliance_id = a.alliance_id and o.user_id = a.user_id))`
    : sql`null`;

  let inserted;
  try {
    inserted = await db().execute(sql`
      insert into ${allianceMembers} (alliance_id, in_game_name, battlegroup, role, user_id, officer_appointed_by)
      select ${allianceId.data}, ${inGameName}, ${battlegroup}::smallint, ${role}::member_role, ${userId}, ${role === "officer" ? (await getViewer()).userId : null}
      where (select count(*) from ${allianceMembers} where alliance_id = ${allianceId.data} and disabled_at is null) < ${MAX_ALLIANCE_MEMBERS}
        and ${accountId ? sql`${userId} is not null` : sql`true`}
        and (select count(*) from ${allianceMembers} where alliance_id = ${allianceId.data} and battlegroup = ${battlegroup} and disabled_at is null) < ${MEMBERS_PER_BATTLEGROUP}
      returning id
    `);
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { ok: false, message: await takenName(allianceId.data, inGameName) };
    }
    throw error;
  }
  if (inserted.rows.length === 0) {
    return {
      ok: false,
      message: `Battlegroup ${battlegroup} is full (${MEMBERS_PER_BATTLEGROUP} members) or the alliance has ${MAX_ALLIANCE_MEMBERS}${accountId ? ", or the account is already linked" : ""}.`,
    };
  }
  if (accountId) {
    notifyAccepted(Number(inserted.rows[0]!.id), (await getViewer()).userId);
  }
  await recordChange("members", `Added ${inGameName} to BG${battlegroup} as ${role}`);
  revalidatePath("/", "layout");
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
  const parsed = memberInputSchema.safeParse(Object.fromEntries(formData));
  const id = memberIdSchema.safeParse(formData.get("memberId"));
  if (!parsed.success) return firstIssue(parsed.error);
  if (!id.success) return FORM_ERROR;
  if (!(await canManageRow("member", id.data))) return READ_ONLY;
  const { inGameName, battlegroup, role } = parsed.data;
  const swapValue = formData.get("swapWith");
  const swap = swapValue ? memberIdSchema.safeParse(swapValue) : undefined;
  if (swap && (!swap.success || swap.data === id.data)) return FORM_ERROR;

  if (role === "member" && !(await canDemote(id.data))) return PROTECTED;
  // Kept while they stay an officer, set on a promotion, cleared on a demotion.
  const appointedBy = sql`case when ${role}::member_role = 'member' then null
    when m.role = 'officer' then m.officer_appointed_by
    else ${(await getViewer()).userId}::text end`;

  if (role === "officer") await revokeLinksOnPromotion(id.data);

  const [before] = await db()
    .select({
      name: allianceMembers.inGameName,
      battlegroup: allianceMembers.battlegroup,
      role: allianceMembers.role,
    })
    .from(allianceMembers)
    .where(eq(allianceMembers.id, id.data))
    .limit(1);

  let updated;
  try {
    updated = swap?.success
      ? await db().execute(sql`
          update ${allianceMembers} as m
          set battlegroup = case when m.id = ${id.data} then ${battlegroup}::smallint
                else (select battlegroup from ${allianceMembers} where id = ${id.data}) end,
              in_game_name = case when m.id = ${id.data} then ${inGameName} else m.in_game_name end,
              role = case when m.id = ${id.data} then ${role}::member_role else m.role end,
              officer_appointed_by = case when m.id = ${id.data} then ${appointedBy} else m.officer_appointed_by end,
              updated_at = now()
          where m.id in (${id.data}, ${swap.data})
            and (select battlegroup from ${allianceMembers} where id = ${swap.data} and disabled_at is null) = ${battlegroup}
            and (select battlegroup from ${allianceMembers} where id = ${id.data}) <> ${battlegroup}
            and (select alliance_id from ${allianceMembers} where id = ${id.data})
              = (select alliance_id from ${allianceMembers} where id = ${swap.data})
          returning m.id
        `)
      : await db().execute(sql`
          update ${allianceMembers} as m
          set in_game_name = ${inGameName},
              battlegroup = ${battlegroup}::smallint, role = ${role}::member_role,
              officer_appointed_by = ${appointedBy}, updated_at = now()
          where m.id = ${id.data}
            and (
              m.battlegroup = ${battlegroup}
              or (select count(*) from ${allianceMembers} o
                  where o.alliance_id = m.alliance_id and o.battlegroup = ${battlegroup}
                    and o.disabled_at is null) < ${MEMBERS_PER_BATTLEGROUP}
            )
          returning m.id
        `);
  } catch (error) {
    if (isUniqueViolation(error)) {
      return {
        ok: false,
        message: `${inGameName} is already taken, by a member or by someone who left.`,
      };
    }
    throw error;
  }
  if (updated.rows.length === 0) {
    return {
      ok: false,
      message: swap
        ? "Could not swap: the members changed in the meantime. Reload and try again."
        : `Battlegroup ${battlegroup} is full (${MEMBERS_PER_BATTLEGROUP} members), or this member no longer exists.`,
    };
  }
  const changes: string[] = [];
  if (before && before.name !== inGameName) changes.push(`renamed from ${before.name}`);
  if (before && before.battlegroup !== battlegroup) {
    changes.push(`moved from BG${before.battlegroup} to BG${battlegroup}`);
  }
  if (before && before.role !== role) {
    changes.push(role === "officer" ? "promoted to officer" : "demoted to member");
  }
  await recordChange(
    "members",
    swap
      ? `Swapped ${inGameName} into BG${battlegroup}`
      : `${inGameName}: ${changes.length > 0 ? changes.join(", ") : "saved without changes"}`,
  );
  revalidatePath("/", "layout");
  return { ok: true, message: `${inGameName} saved.`, savedAt: Date.now() };
}

/** Why a name cannot be added again: it belongs to a member, or to someone who was removed. */
async function takenName(allianceId: number, inGameName: string): Promise<string> {
  const [removed] = await db()
    .select({ id: allianceMembers.id })
    .from(allianceMembers)
    .where(
      and(
        eq(allianceMembers.allianceId, allianceId),
        sql`lower(${allianceMembers.inGameName}) = lower(${inGameName})`,
        isNotNull(allianceMembers.disabledAt),
      ),
    )
    .limit(1);
  return removed
    ? `${inGameName} was removed from this alliance. Only the hub admin can bring them back.`
    : `${inGameName} is already in the alliance.`;
}

/** On a promotion the links made for the plain member stop working: they would give the role. */
async function revokeLinksOnPromotion(memberId: number) {
  await db()
    .update(allianceInvites)
    .set({ revokedAt: sql`now()` })
    .where(
      and(
        eq(allianceInvites.memberId, memberId),
        isNull(allianceInvites.revokedAt),
        sql`exists (select 1 from ${allianceMembers} m where m.id = ${memberId} and m.role = 'member')`,
      ),
    );
}

/** Removes a member from the alliance. Nothing is deleted: see `disableMember`. */
export async function removeMember(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const id = memberIdSchema.safeParse(formData.get("memberId"));
  if (!id.success) return FORM_ERROR;
  if (!(await canManageRow("member", id.data))) return READ_ONLY;
  if (!(await canDemote(id.data))) return PROTECTED;
  await disableMember(id.data, (await getViewer()).userId);
  await recordChange("members", `Removed ${await memberLabel(id.data)} from the alliance`);
  revalidatePath("/", "layout");
  return { ok: true, savedAt: Date.now() };
}

/** Brings a removed player back into a battlegroup, swapping with a member when it is full. */
export async function restoreMember(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  if (!(await isHubAdmin())) return { ok: false, message: "Only the hub admin can do this." };
  const id = memberIdSchema.safeParse(formData.get("memberId"));
  const battlegroup = memberInputSchema.shape.battlegroup.safeParse(formData.get("battlegroup"));
  const swapValue = formData.get("swapWith");
  const swap = swapValue ? memberIdSchema.safeParse(swapValue) : null;
  if (!id.success || !battlegroup.success || (swap && !swap.success)) return FORM_ERROR;
  const restored = await reenableMember({
    memberId: id.data,
    battlegroup: battlegroup.data,
    swapWith: swap?.data ?? null,
    byUserId: (await getViewer()).userId,
  });
  if (!restored) {
    return {
      ok: false,
      message: `Could not re-enable: battlegroup ${battlegroup.data} is full or changed in the meantime. Reload and try again.`,
    };
  }
  await recordChange("members", `Restored ${await memberLabel(id.data)}`);
  revalidatePath("/", "layout");
  return { ok: true, savedAt: Date.now() };
}

/** Changes only the role of a member (the quick "make officer" button). */
export async function setMemberRole(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const id = memberIdSchema.safeParse(formData.get("memberId"));
  const role = memberInputSchema.shape.role.safeParse(formData.get("role"));
  if (!id.success || !role.success) return FORM_ERROR;
  if (!(await canManageRow("member", id.data))) return READ_ONLY;
  if (role.data === "member" && !(await canDemote(id.data))) return PROTECTED;
  if (role.data === "officer") await revokeLinksOnPromotion(id.data);
  const appointedBy = (await getViewer()).userId;
  await db()
    .update(allianceMembers)
    .set({
      role: role.data,
      officerAppointedBy:
        role.data === "officer"
          ? sql`case when ${allianceMembers.role} = 'officer' then ${allianceMembers.officerAppointedBy} else ${appointedBy}::text end`
          : null,
      updatedAt: sql`now()`,
    })
    .where(eq(allianceMembers.id, id.data));
  await recordChange("members", `Made ${await memberLabel(id.data)} ${role.data}`);
  revalidatePath("/", "layout");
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
  const allianceId = memberIdSchema.safeParse(formData.get("allianceId"));
  const file = formData.get("file");
  if (!allianceId.success) return FORM_ERROR;
  if (!(await canManageAlliance(allianceId.data))) return READ_ONLY;
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, message: "Choose a CSV file first." };
  }
  if (file.size > MAX_IMPORT_BYTES) return { ok: false, message: "The file is too big." };

  const { members, issues } = parseMembersCsv(await file.text());
  if (issues.length > 0) return { ok: false, message: formatIssues(issues) };

  const rowsNow = await db()
    .select({
      battlegroup: allianceMembers.battlegroup,
      inGameName: allianceMembers.inGameName,
      disabledAt: allianceMembers.disabledAt,
    })
    .from(allianceMembers)
    .where(eq(allianceMembers.allianceId, allianceId.data));
  // Names stay taken by removed players; seats do not.
  const existing = rowsNow.filter((member) => member.disabledAt === null);
  const taken = new Set(existing.map((member) => member.inGameName.toLowerCase()));
  const removed = new Set(
    rowsNow.filter((member) => member.disabledAt).map((member) => member.inGameName.toLowerCase()),
  );
  const duplicates = members.filter((member) => taken.has(member.inGameName.toLowerCase()));
  const problems = [
    ...duplicates.map((member) => `${member.inGameName} is already in the alliance.`),
    ...members
      .filter((member) => removed.has(member.inGameName.toLowerCase()))
      .map((member) => `${member.inGameName} was removed: only the hub admin can bring them back.`),
    ...checkImportLimits(existing, members),
  ];
  if (problems.length > 0) return { ok: false, message: problems.join("\n") };

  // The checks above are repeated inside the statement so concurrent writes cannot go over.
  const appointedBy = (await getViewer()).userId;
  const rows = sql.join(
    members.map(
      (member) =>
        sql`(${member.inGameName}, ${member.battlegroup}::smallint, ${member.role}::member_role)`,
    ),
    sql`, `,
  );
  let inserted;
  try {
    inserted = await db().execute(sql`
      with incoming(in_game_name, battlegroup, role) as (values ${rows})
      insert into ${allianceMembers} (alliance_id, in_game_name, battlegroup, role, officer_appointed_by)
      select ${allianceId.data}, in_game_name, battlegroup, role,
        case when role = 'officer' then ${appointedBy}::text end
      from incoming
      where (select count(*) from ${allianceMembers} where alliance_id = ${allianceId.data})
              + (select count(*) from incoming) <= ${MAX_ALLIANCE_MEMBERS}
        and not exists (
          select 1 from (select battlegroup, count(*) as added from incoming group by battlegroup) g
          where g.added + (select count(*) from ${allianceMembers}
                where alliance_id = ${allianceId.data} and battlegroup = g.battlegroup
                  and disabled_at is null) > ${MEMBERS_PER_BATTLEGROUP})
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
  await recordChange("members", "Imported members");
  revalidatePath("/", "layout");
  const count = inserted.rows.length;
  const message = `Imported ${count} ${count === 1 ? "member" : "members"}.`;
  return { ok: true, message, savedAt: Date.now() };
}

function formatIssues(issues: { line: number; message: string }[]): string {
  const shown = issues.slice(0, 8).map((issue) => `Line ${issue.line}: ${issue.message}`);
  if (issues.length > shown.length) shown.push(`…and ${issues.length - shown.length} more.`);
  return shown.join("\n");
}

/** What the copy dialog needs to know about the destination: its players and how many champions. */
export interface CopyPreview {
  targets: {
    id: number;
    inGameName: string;
    userId: string | null;
    battlegroup: number;
    disabled: boolean;
    roster: number;
  }[];
  /** Champions of each player of the source alliance. */
  sourceRosters: Record<number, number>;
}

/** The destination as it is now, for the hub admin looking at the copy dialog. Null when refused. */
export async function previewCopy(destinationId: number): Promise<CopyPreview | null> {
  const access = await getAccess();
  if (!(await isHubAdmin()) || !access) return null;
  const parsed = memberIdSchema.safeParse(destinationId);
  if (!parsed.success || parsed.data === access.allianceId) return null;
  if (!(await getMyAlliances()).some((entry) => entry.id === parsed.data)) return null;
  const sources = await db()
    .select({ id: allianceMembers.id })
    .from(allianceMembers)
    .where(
      and(eq(allianceMembers.allianceId, access.allianceId), isNull(allianceMembers.disabledAt)),
    );
  const [targets, sourceRosters] = await Promise.all([
    getCopyTargets(parsed.data),
    getRosterSizes(sources.map((row) => row.id)),
  ]);
  return { targets, sourceRosters };
}

/**
 * Copies players of the open alliance into another one (see `copyPlayers`). Only the hub admin.
 * Each `choice` is "memberId:battlegroup". Nothing of the source alliance changes.
 */
export async function copyPlayersToAlliance(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const viewer = await getViewer();
  const access = await getAccess();
  if (!viewer.hubAdmin || !access) return { ok: false, message: "Only the hub admin can do this." };
  const destination = memberIdSchema.safeParse(formData.get("destinationId"));
  if (!destination.success || destination.data === access.allianceId) return FORM_ERROR;
  if (!(await getMyAlliances()).some((entry) => entry.id === destination.data)) return FORM_ERROR;
  const choices = formData
    .getAll("choice")
    .map((value) => String(value).split(":").map(Number))
    .map(([memberId, battlegroup]) => ({ memberId: memberId ?? 0, battlegroup: battlegroup ?? 0 }));
  const unique = new Set(choices.map((choice) => choice.memberId));
  if (
    choices.length === 0 ||
    unique.size !== choices.length ||
    choices.some(
      (c) => !Number.isInteger(c.memberId) || c.memberId < 1 || ![1, 2, 3].includes(c.battlegroup),
    )
  ) {
    return FORM_ERROR;
  }
  let copied = 0;
  try {
    copied = await copyPlayers({
      fromId: access.allianceId,
      toId: destination.data,
      choices,
      byUserId: viewer.userId,
    });
  } catch (error) {
    if (!isUniqueViolation(error)) throw error;
  }
  if (copied !== choices.length) {
    return {
      ok: false,
      message:
        "Nothing was copied: a place or a name changed in the meantime. Close the dialog and try again.",
    };
  }
  await recordChange("members", "Copied players to another alliance");
  revalidatePath("/", "layout");
  return {
    ok: true,
    savedAt: Date.now(),
    message: `${copied} ${copied === 1 ? "player" : "players"} copied.`,
  };
}
