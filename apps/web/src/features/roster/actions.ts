"use server";

import { champions, rosterEntries } from "@mcoc/db/schema";
import { and, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { revalidatePath } from "next/cache";

import { db } from "@/lib/db";

import { canEditRoster } from "./permissions";
import { rosterInputSchema, rosterRemoveSchema, starsAllowed } from "./schema";

export interface RosterActionState {
  ok: boolean;
  message?: string | undefined;
  /** Bumped on every successful save, so a form can react to it. */
  savedAt?: number | undefined;
}

const READ_ONLY: RosterActionState = {
  ok: false,
  message: "Rosters are read-only here until accounts arrive.",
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
  const parsed = rosterInputSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Check the fields." };
  }
  const input = parsed.data;
  if (!canEditRoster(input.memberId)) return READ_ONLY;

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
          updatedAt: sql`now()`,
        })
        .where(and(eq(rosterEntries.id, entryId), eq(rosterEntries.memberId, values.memberId)))
        .returning({ id: rosterEntries.id });
      if (updated.length === 0) return { ok: false, message: "That entry no longer exists." };
    } else {
      await db()
        .insert(rosterEntries)
        .values(values)
        .onConflictDoUpdate({
          target: [rosterEntries.memberId, rosterEntries.championId, rosterEntries.stars],
          set: {
            rank: values.rank,
            signature: values.signature,
            ascension: values.ascension,
            updatedAt: sql`now()`,
          },
        });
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
  revalidatePath("/roster");
  return { ok: true, message: `${champion.name} ${input.stars}★ saved.`, savedAt: Date.now() };
}

/** Removes one entry from a roster. The dialog asks for confirmation before calling this. */
export async function removeRosterEntry(
  _previous: RosterActionState,
  formData: FormData,
): Promise<RosterActionState> {
  const parsed = rosterRemoveSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, message: "Nothing to remove." };
  if (!canEditRoster(parsed.data.memberId)) return READ_ONLY;
  await db()
    .delete(rosterEntries)
    .where(
      and(
        eq(rosterEntries.id, parsed.data.entryId),
        eq(rosterEntries.memberId, parsed.data.memberId),
      ),
    );
  revalidatePath("/roster");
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
  const unique = new Map<string, z.infer<typeof rosterInputSchema>>();
  for (const [index, row] of rows.data.entries()) {
    const parsed = rosterInputSchema.safeParse({ ...row, memberId });
    if (!parsed.success) {
      return {
        ok: false,
        message: `Row ${index + 1}: ${parsed.error.issues[0]?.message ?? "check the values."}`,
      };
    }
    unique.set(`${parsed.data.championId}|${parsed.data.stars}`, parsed.data);
  }
  const values = [...unique.values()].map(({ entryId: _entryId, ...rest }) => rest);
  if (!canEditRoster(memberId)) return READ_ONLY;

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
    .select({ championId: rosterEntries.championId, stars: rosterEntries.stars })
    .from(rosterEntries)
    .where(
      and(
        eq(rosterEntries.memberId, memberId),
        inArray(rosterEntries.championId, [...byId.keys()]),
      ),
    );
  const have = new Set(existing.map((e) => `${e.championId}|${e.stars}`));
  const updated = values.filter((v) => have.has(`${v.championId}|${v.stars}`)).length;

  try {
    await db()
      .insert(rosterEntries)
      .values(values)
      .onConflictDoUpdate({
        target: [rosterEntries.memberId, rosterEntries.championId, rosterEntries.stars],
        set: {
          rank: sql`excluded.rank`,
          signature: sql`excluded.signature`,
          ascension: sql`excluded.ascension`,
          updatedAt: sql`now()`,
        },
      });
  } catch (error) {
    if (hasErrorCode(error, "23503"))
      return { ok: false, message: "That member no longer exists." };
    throw error;
  }
  revalidatePath("/roster");
  return {
    ok: true,
    created: values.length - updated,
    updated,
    message: `${values.length} champions imported.`,
    savedAt: Date.now(),
  };
}
