"use server";

import { appMeta } from "@mcoc/db/schema";
import { sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import { isHubAdmin } from "@/features/alliance/permissions";
import { recordChange } from "@/features/activity/record";
import { db } from "@/lib/db";

import { ascensionLimitsSchema } from "./limits";
import { ASCENSION_LIMITS_KEY } from "./queries";

export interface GameSettingsState {
  ok: boolean;
  message?: string | undefined;
}

export async function saveAscensionLimits(
  _previous: GameSettingsState,
  formData: FormData,
): Promise<GameSettingsState> {
  if (!(await isHubAdmin())) {
    return { ok: false, message: "Only the hub admin can change the game settings." };
  }
  const parsed = ascensionLimitsSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Check the fields." };
  }
  const value = JSON.stringify(parsed.data);
  await db()
    .insert(appMeta)
    .values({ key: ASCENSION_LIMITS_KEY, value })
    .onConflictDoUpdate({ target: appMeta.key, set: { value, updatedAt: sql`now()` } });
  await recordChange("game-settings", "Changed the ascension limits");
  revalidatePath("/", "layout");
  return { ok: true, message: "Saved." };
}
