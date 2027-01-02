"use server";

import { markFlagSeen } from "@/features/guide/flags";

import { whatsNewFlag } from "./logic";
import { releases } from "./releases";

/** The sheet of this release was shown to the person: do not open it by itself again. */
export async function markWhatsNewSeen(id: string): Promise<void> {
  if (!releases.some((release) => release.id === id)) return;
  await markFlagSeen(whatsNewFlag(id));
}
