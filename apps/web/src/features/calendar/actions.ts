"use server";

import { alliances, gameGlobals, gamePeriods, gameTierSettings } from "@mcoc/db/schema";
import { inheritSettings } from "@mcoc/game-data/calendar";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import type { z } from "zod";

import { canEditGame, isHubAdmin } from "@/features/alliance/permissions";
import { getAccess } from "@/features/auth/access";
import type { DefenseActionState } from "@/features/defense/actions";
import { canPlanDefense } from "@/features/defense/permissions";
import { globalSchema, removeGlobalSchema } from "@/features/defense/schema";
import { tierSettingsSchema } from "@/features/war/schema";
import { recordChange } from "@/features/activity/record";
import { db } from "@/lib/db";

import { participationSchema, periodSchema } from "./schema";

const OFFICERS_ONLY: DefenseActionState = {
  ok: false,
  message: "Only officers change the globals and bans.",
};

const HUB_ONLY: DefenseActionState = {
  ok: false,
  message: "Only the hub admin changes the dates.",
};

const firstIssue = (error: z.ZodError): DefenseActionState => ({
  ok: false,
  message: error.issues[0]?.message ?? "Check the fields.",
});

async function refresh(summary: string) {
  await recordChange("game-settings", summary);
  revalidatePath("/", "layout");
}

/** Whether the alliance being looked at enters the wars of a season and of an off season. */
export async function saveParticipation(input: {
  playsSeason: boolean;
  playsOffSeason: boolean;
}): Promise<DefenseActionState> {
  const parsed = participationSchema.safeParse(input);
  if (!parsed.success) return firstIssue(parsed.error);
  const access = await getAccess();
  if (!access || !(await canPlanDefense())) {
    return { ok: false, message: "Only officers can change this." };
  }
  await db().update(alliances).set(parsed.data).where(eq(alliances.id, access.allianceId));
  await refresh("Changed the wars the alliance plays");
  return { ok: true, message: "Saved." };
}

/** Adds a period to the calendar, or changes its dates. What is typed is never overwritten. */
export async function savePeriod(
  _previous: DefenseActionState,
  formData: FormData,
): Promise<DefenseActionState> {
  const parsed = periodSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return firstIssue(parsed.error);
  if (!(await isHubAdmin())) return HUB_ONLY;
  const { number, kind, startsOn, endsOn, attackersPerMember } = parsed.data;
  const values = {
    startsOn,
    endsOn: endsOn ?? null,
    attackersPerMember,
    source: "manual",
  } as const;
  await db()
    .insert(gamePeriods)
    .values({ number, kind, ...values })
    .onConflictDoUpdate({ target: [gamePeriods.number, gamePeriods.kind], set: values });
  await inheritSettings(db(), { number, kind });
  await refresh("Saved a war period");
  return { ok: true, message: "Calendar saved." };
}

/** Sets the attack or defense global of a period. */
export async function saveGlobal(
  _previous: DefenseActionState,
  formData: FormData,
): Promise<DefenseActionState> {
  const parsed = globalSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return firstIssue(parsed.error);
  if (!(await canEditGame())) return OFFICERS_ONLY;
  const { periodId, side, name, tag, championIds, lines } = parsed.data;
  await db()
    .insert(gameGlobals)
    .values({ periodId, side, name, tag, championIds, lines })
    .onConflictDoUpdate({
      target: [gameGlobals.periodId, gameGlobals.side],
      set: { name, tag, championIds, lines },
    });
  await refresh("Saved a global");
  return { ok: true, message: "Global saved." };
}

/** Removes the global of one side. The page asks for confirmation first. */
export async function removeGlobal(
  _previous: DefenseActionState,
  formData: FormData,
): Promise<DefenseActionState> {
  const parsed = removeGlobalSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return firstIssue(parsed.error);
  if (!(await canEditGame())) return OFFICERS_ONLY;
  await db()
    .delete(gameGlobals)
    .where(
      and(eq(gameGlobals.periodId, parsed.data.periodId), eq(gameGlobals.side, parsed.data.side)),
    );
  await refresh("Removed a global");
  return { ok: true, message: "Global removed." };
}

/** Sets the fixed bans and the ban-immune champions of one tier of a period. */
export async function saveTierSettings(
  _previous: DefenseActionState,
  formData: FormData,
): Promise<DefenseActionState> {
  const parsed = tierSettingsSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return firstIssue(parsed.error);
  if (!(await canEditGame())) return OFFICERS_ONLY;
  const { periodId, tier, fixedBanIds, immuneIds } = parsed.data;
  await db()
    .insert(gameTierSettings)
    .values({ periodId, tier, fixedBanIds, immuneIds })
    .onConflictDoUpdate({
      target: [gameTierSettings.periodId, gameTierSettings.tier],
      set: { fixedBanIds, immuneIds },
    });
  await refresh("Saved tier settings");
  return { ok: true, message: `Tier ${tier} saved.` };
}
