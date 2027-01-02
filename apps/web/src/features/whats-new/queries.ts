import "server-only";

import { getAccess, getViewer } from "@/features/auth/access";
import { mayPlan } from "@/features/auth/access-rules";
import { ONBOARDING_TOUR } from "@/features/guide/flag-names";
import { hasSeen } from "@/features/guide/flags";

import { latestFor, whatsNewFlag } from "./logic";

/**
 * Whether the news for officers is for this person: by the rights they have in the alliance in
 * use (so the hub admin testing as a player sees what a player sees), or, on a page with no
 * alliance, by being an officer anywhere.
 */
async function isOfficer(): Promise<boolean> {
  const [viewer, access] = await Promise.all([getViewer(), getAccess().catch(() => null)]);
  if (access) return mayPlan(access.role);
  return viewer.hubAdmin || viewer.memberships.some((row) => row.role === "officer");
}

/** The latest release for this person, and whether its sheet is still to be opened by itself. */
export async function getWhatsNew() {
  const latest = latestFor(await isOfficer());
  if (!latest) return null;
  // Someone who has not even seen the welcome tour is new: the tour comes first, not the news.
  const due = (await hasSeen(ONBOARDING_TOUR)) && !(await hasSeen(whatsNewFlag(latest.id)));
  return { ...latest, due };
}
