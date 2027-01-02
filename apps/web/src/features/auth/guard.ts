import "server-only";

import { notFound } from "next/navigation";

import { getAccess, getViewer } from "./access";
import { mayPlan } from "./access-rules";

/**
 * For the pages of the Admin group: for a plain member they do not exist (the "not found" page,
 * the same as an address that is not there). With the database down the page stays, to say what
 * is unavailable.
 */
export async function requirePlanner(): Promise<void> {
  if ((await getViewer()).hubAdmin) return;
  const access = await getAccess().catch(() => null);
  if (access && !mayPlan(access.role)) notFound();
}
