"use server";

import { champions, rosterEntries } from "@mcoc/db/schema";
import { and, eq, sql } from "drizzle-orm";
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

  try {
    await db()
      .insert(rosterEntries)
      .values(input)
      .onConflictDoUpdate({
        target: [rosterEntries.memberId, rosterEntries.championId, rosterEntries.stars],
        set: {
          rank: input.rank,
          signature: input.signature,
          ascension: input.ascension,
          updatedAt: sql`now()`,
        },
      });
  } catch (error) {
    // 23503: the member was deleted in the meantime.
    if (hasErrorCode(error, "23503"))
      return { ok: false, message: "That member no longer exists." };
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
