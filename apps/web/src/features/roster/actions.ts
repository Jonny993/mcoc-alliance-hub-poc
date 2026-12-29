"use server";

import { champions, rosterEntries } from "@mcoc/db/schema";
import { and, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { revalidatePath } from "next/cache";

import { getAscensionLimits } from "@/features/game/queries";
import { championLabel, memberLabel } from "@/features/activity/names";
import { recordChange } from "@/features/activity/record";
import { db } from "@/lib/db";

import { getAccess } from "@/features/auth/access";
import { mayDeleteRoster } from "@/features/auth/access-rules";

import { deleteRoster } from "./delete-roster";
import { canEditRoster } from "./permissions";
import { planBulkVerify } from "./bulk-verify";
import { resolveReviewedRow, type RosterValues } from "./import-merge";
import {
  rosterBulkSchema,
  rosterInputSchema,
  rosterRemoveSchema,
  starsAllowed,
  type RosterInput,
} from "./schema";

export interface RosterActionState {
  ok: boolean;
  message?: string | undefined;
  /** Bumped on every successful save, so a form can react to it. */
  savedAt?: number | undefined;
}

const READ_ONLY: RosterActionState = {
  ok: false,
  message: "You can only change your own roster.",
};

function hasErrorCode(error: unknown, code: string): boolean {
  for (let current = error; current instanceof Error; current = current.cause) {
    if ((current as { code?: unknown }).code === code) return true;
  }
  return false;
}

/**
 * Adds a champion to a roster, or updates it when the member already has that champion at the same
 * star level.
 */
export async function saveRosterEntry(
  _previous: RosterActionState,
  formData: FormData,
): Promise<RosterActionState> {
  const parsed = rosterInputSchema(await getAscensionLimits()).safeParse(
    Object.fromEntries(formData),
  );
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Check the fields." };
  }
  const input = parsed.data;
  if (!(await canEditRoster(input.memberId))) return READ_ONLY;

  const [champion] = await db()
    .select({ name: champions.name, maxRarity: champions.maxRarity })
    .from(champions)
    .where(eq(champions.id, input.championId))
    .limit(1);
  if (!champion) return { ok: false, message: "That champion does not exist." };
  if (!starsAllowed(input.stars, champion.maxRarity)) {
    return {
      ok: false,
      message: `${champion.name} is not available at ${input.stars}★ (maximum ${champion.maxRarity}★).`,
    };
  }

  const { entryId, ...values } = input;
  // Whether the entry is new, for the activity log.
  let created = false;
  try {
    if (entryId !== undefined) {
      // Editing: the entry may move to another star level, unless that one already exists.
      const updated = await db()
        .update(rosterEntries)
        .set({
          stars: values.stars,
          rank: values.rank,
          signature: values.signature,
          ascension: values.ascension,
          // Saved by hand: nothing here is a guess any more.
          rankEstimated: false,
          signatureEstimated: false,
          updatedAt: sql`now()`,
        })
        .where(and(eq(rosterEntries.id, entryId), eq(rosterEntries.memberId, values.memberId)))
        .returning({ id: rosterEntries.id });
      if (updated.length === 0) return { ok: false, message: "That entry no longer exists." };
    } else {
      const [row] = await db()
        .insert(rosterEntries)
        .values(values)
        .onConflictDoUpdate({
          target: [rosterEntries.memberId, rosterEntries.championId, rosterEntries.stars],
          set: {
            rank: values.rank,
            signature: values.signature,
            ascension: values.ascension,
            rankEstimated: false,
            signatureEstimated: false,
            updatedAt: sql`now()`,
          },
        })
        // xmax is 0 only on a row that was just inserted, not on one that was updated.
        .returning({ inserted: sql<boolean>`(xmax = 0)` });
      created = row?.inserted === true;
    }
  } catch (error) {
    // 23503: the member was deleted in the meantime.
    if (hasErrorCode(error, "23503"))
      return { ok: false, message: "That member no longer exists." };
    // 23505: editing to a star level the member already has for this champion.
    if (hasErrorCode(error, "23505")) {
      return {
        ok: false,
        message: `You already have ${champion.name} at ${values.stars}★. Edit that one instead.`,
      };
    }
    throw error;
  }
  await recordChange(
    "roster",
    `${created ? "Inserted" : "Updated"} ${champion.name} ${input.stars}★ in the roster of ${await memberLabel(input.memberId)}`,
  );
  revalidatePath("/", "layout");
  return { ok: true, message: `${champion.name} ${input.stars}★ saved.`, savedAt: Date.now() };
}

/** Removes one entry from a roster. The dialog asks for confirmation before calling this. */
export async function removeRosterEntry(
  _previous: RosterActionState,
  formData: FormData,
): Promise<RosterActionState> {
  const parsed = rosterRemoveSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, message: "Nothing to remove." };
  if (!(await canEditRoster(parsed.data.memberId))) return READ_ONLY;
  // The delete hands back what it removed, so the log can name it.
  const [removed] = await db()
    .delete(rosterEntries)
    .where(
      and(
        eq(rosterEntries.id, parsed.data.entryId),
        eq(rosterEntries.memberId, parsed.data.memberId),
      ),
    )
    .returning({ championId: rosterEntries.championId, stars: rosterEntries.stars });
  await recordChange(
    "roster",
    `Removed ${removed ? await championLabel(removed.championId, removed.stars) : "a champion"} from the roster of ${await memberLabel(parsed.data.memberId)}`,
  );
  revalidatePath("/", "layout");
  return { ok: true, savedAt: Date.now() };
}

/**
 * Deletes a whole roster, with the member's defenders and planned fights in open plans. Officers and
 * the hub admin only: a member cannot wipe even their own roster. The dialog asks first.
 */
export async function deleteMemberRoster(memberId: number): Promise<RosterActionState> {
  const access = await getAccess();
  if (!access || !mayDeleteRoster(access.role) || !(await canEditRoster(memberId))) {
    return { ok: false, message: "Only officers can delete a roster." };
  }
  await deleteRoster(memberId);
  await recordChange("roster", `Deleted the whole roster of ${await memberLabel(memberId)}`);
  revalidatePath("/", "layout");
  return { ok: true, savedAt: Date.now() };
}

export interface ImportActionState extends RosterActionState {
  created?: number | undefined;
  updated?: number | undefined;
}

const MAX_IMPORT_ROWS = 600;

const importRowsSchema = z.array(
  z.object({
    championId: z.number(),
    stars: z.number(),
    rank: z.number(),
    signature: z.number(),
    ascension: z.number(),
    rankEstimated: z.boolean().default(false),
    signatureEstimated: z.boolean().default(false),
    awakened: z.boolean().nullable().default(null),
  }),
);

/**
 * Saves the reviewed rows of a screenshot import in one go. Every row goes through the same rules as
 * the add dialog; one bad row rejects the whole import, so nothing is half saved. A champion the member
 * already has at the same stars is updated.
 */
export async function importRosterEntries(
  _previous: ImportActionState,
  formData: FormData,
): Promise<ImportActionState> {
  let raw: unknown;
  try {
    raw = JSON.parse(String(formData.get("rows") ?? "[]"));
  } catch {
    return { ok: false, message: "The import could not be read. Try again." };
  }
  const rows = importRowsSchema.safeParse(raw);
  if (!rows.success) return { ok: false, message: "The import could not be read. Try again." };
  if (rows.data.length === 0) return { ok: false, message: "There is nothing to import." };
  if (rows.data.length > MAX_IMPORT_ROWS) {
    return { ok: false, message: `Import at most ${MAX_IMPORT_ROWS} champions at a time.` };
  }

  const memberId = Number(formData.get("memberId"));
  // Same champion and stars twice: the later row wins, as it would in the review screen.
  const unique = new Map<string, { input: RosterInput; row: (typeof rows.data)[number] }>();
  const limits = await getAscensionLimits();
  const schema = rosterInputSchema(limits);
  for (const [index, row] of rows.data.entries()) {
    const parsed = schema.safeParse({ ...row, memberId });
    if (!parsed.success) {
      return {
        ok: false,
        message: `Row ${index + 1}: ${parsed.error.issues[0]?.message ?? "check the values."}`,
      };
    }
    unique.set(`${parsed.data.championId}|${parsed.data.stars}`, { input: parsed.data, row });
  }
  const reviewed = [...unique.values()];
  const values = reviewed.map(({ input: { entryId: _entryId, ...rest } }) => rest);
  if (!(await canEditRoster(memberId))) return READ_ONLY;

  const known = await db()
    .select({ id: champions.id, name: champions.name, maxRarity: champions.maxRarity })
    .from(champions)
    .where(inArray(champions.id, [...new Set(values.map((v) => v.championId))]));
  const byId = new Map(known.map((c) => [c.id, c]));
  for (const value of values) {
    const champion = byId.get(value.championId);
    if (!champion) return { ok: false, message: "A champion in the import does not exist." };
    if (!starsAllowed(value.stars, champion.maxRarity)) {
      return {
        ok: false,
        message: `${champion.name} is not available at ${value.stars}★ (maximum ${champion.maxRarity}★).`,
      };
    }
  }

  const existing = await db()
    .select({
      championId: rosterEntries.championId,
      stars: rosterEntries.stars,
      rank: rosterEntries.rank,
      signature: rosterEntries.signature,
      ascension: rosterEntries.ascension,
      rankEstimated: rosterEntries.rankEstimated,
      signatureEstimated: rosterEntries.signatureEstimated,
    })
    .from(rosterEntries)
    .where(
      and(
        eq(rosterEntries.memberId, memberId),
        inArray(rosterEntries.championId, [...byId.keys()]),
      ),
    );
  const have = new Map<string, RosterValues>(
    existing.map(({ championId, stars, ...stored }) => [`${championId}|${stars}`, stored]),
  );
  const updated = values.filter((v) => have.has(`${v.championId}|${v.stars}`)).length;
  // Numbers the screenshots did not show never replace what the roster already has.
  const resolved = reviewed.map(({ input, row }) => ({
    memberId,
    championId: input.championId,
    stars: input.stars,
    ...resolveReviewedRow(have.get(`${input.championId}|${input.stars}`) ?? null, row, limits),
  }));

  try {
    await db()
      .insert(rosterEntries)
      .values(resolved)
      .onConflictDoUpdate({
        target: [rosterEntries.memberId, rosterEntries.championId, rosterEntries.stars],
        set: {
          rank: sql`excluded.rank`,
          signature: sql`excluded.signature`,
          ascension: sql`excluded.ascension`,
          rankEstimated: sql`excluded.rank_estimated`,
          signatureEstimated: sql`excluded.signature_estimated`,
          updatedAt: sql`now()`,
        },
      });
  } catch (error) {
    if (hasErrorCode(error, "23503"))
      return { ok: false, message: "That member no longer exists." };
    throw error;
  }
  await recordChange(
    "roster",
    `Imported ${values.length} champions into the roster of ${await memberLabel(memberId)}`,
  );
  revalidatePath("/", "layout");
  return {
    ok: true,
    created: values.length - updated,
    updated,
    message: `${values.length} champions imported.`,
    savedAt: Date.now(),
  };
}

/** A blank form field means "leave it": `z.coerce` would turn it into 0. */
function blankToUndefined(value: FormDataEntryValue | null): FormDataEntryValue | undefined {
  return value === null || value === "" ? undefined : value;
}

/**
 * Sets a rank and/or a signature on the entries of a roster whose numbers are guesses (an import
 * that could not read them), or confirms the guesses as they are. Numbers that were typed or read
 * are never touched, even if their id is in the request.
 */
export async function verifyRosterEntries(
  _previous: RosterActionState,
  formData: FormData,
): Promise<RosterActionState> {
  const parsed = rosterBulkSchema.safeParse({
    memberId: formData.get("memberId"),
    entryIds: formData.getAll("entryId"),
    rank: blankToUndefined(formData.get("rank")),
    signature: blankToUndefined(formData.get("signature")),
    intent: formData.get("intent"),
  });
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Check the fields." };
  }
  const input = parsed.data;
  if (!(await canEditRoster(input.memberId))) return READ_ONLY;

  const entries = await db()
    .select({
      id: rosterEntries.id,
      stars: rosterEntries.stars,
      rankEstimated: rosterEntries.rankEstimated,
      signatureEstimated: rosterEntries.signatureEstimated,
    })
    .from(rosterEntries)
    .where(
      and(eq(rosterEntries.memberId, input.memberId), inArray(rosterEntries.id, input.entryIds)),
    );
  const changes = planBulkVerify(entries, {
    rank: input.rank,
    signature: input.signature,
    confirm: input.intent === "confirm",
  });
  for (const change of changes) {
    await db()
      .update(rosterEntries)
      .set({
        ...(change.rank !== undefined ? { rank: change.rank } : {}),
        ...(change.signature !== undefined ? { signature: change.signature } : {}),
        ...(change.clearRank ? { rankEstimated: false } : {}),
        ...(change.clearSignature ? { signatureEstimated: false } : {}),
        updatedAt: sql`now()`,
      })
      .where(
        and(eq(rosterEntries.memberId, input.memberId), inArray(rosterEntries.id, change.ids)),
      );
  }
  const count = new Set(changes.flatMap((change) => change.ids)).size;
  await recordChange(
    "roster",
    `Verified ${count} champions in the roster of ${await memberLabel(input.memberId)}`,
  );
  revalidatePath("/", "layout");
  return {
    ok: true,
    message: count === 1 ? "1 champion updated." : `${count} champions updated.`,
    savedAt: Date.now(),
  };
}
