import "server-only";

import { getAccess, getViewer } from "@/features/auth/access";
import { mayPlan } from "@/features/auth/access-rules";

import type { TourRole } from "./tours";

/**
 * The version of a tour for this person: officer for the hub admin and for whoever is an officer
 * of the alliance they are in or of any other. Pages outside an alliance (champions, settings)
 * have no current alliance to ask.
 */
export async function tourRole(): Promise<TourRole> {
  const [viewer, access] = await Promise.all([getViewer(), getAccess()]);
  const officer =
    viewer.hubAdmin ||
    mayPlan(access?.role) ||
    viewer.memberships.some((row) => row.role === "officer");
  return officer ? "officer" : "member";
}
