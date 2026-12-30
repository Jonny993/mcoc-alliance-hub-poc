import "server-only";

import { redirect } from "next/navigation";

import { landingPath } from "@/features/guide/landing";

import { getAccess, getViewer } from "./access";
import { mayPlan } from "./access-rules";

/**
 * For the pages of the Admin group: a plain member is sent where the alliance opens (the war plan). With the database down
 * the page stays, to say what is unavailable.
 */
export async function requirePlanner(slug: string): Promise<void> {
  if ((await getViewer()).hubAdmin) return;
  const access = await getAccess().catch(() => null);
  if (access && !mayPlan(access.role)) redirect(await landingPath(slug));
}
