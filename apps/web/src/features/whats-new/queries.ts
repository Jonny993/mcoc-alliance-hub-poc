import "server-only";

import { hasSeen } from "@/features/guide/flags";
import { ONBOARDING_TOUR } from "@/features/guide/flag-names";
import { tourRole } from "@/features/guide/tour-role";

import { latestFor, whatsNewFlag } from "./logic";

/** The latest release for this person, and whether its sheet is still to be opened by itself. */
export async function getWhatsNew() {
  const latest = latestFor((await tourRole()) === "officer");
  if (!latest) return null;
  // Someone who has not even seen the welcome tour is new: the tour comes first, not the news.
  const due = (await hasSeen(ONBOARDING_TOUR)) && !(await hasSeen(whatsNewFlag(latest.id)));
  return { ...latest, due };
}
