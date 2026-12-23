import "server-only";

import type { Route } from "next";
import { redirect } from "next/navigation";

import { getAccess, getViewer } from "./access";
import { mayPlan } from "./access-rules";

/**
 * For the pages of the Admin group: a plain member is sent to the roster. With the database down
 * the page stays, to say what is unavailable.
 */
export async function requirePlanner(slug: string): Promise<void> {
  if ((await getViewer()).hubAdmin) return;
  const access = await getAccess().catch(() => null);
  if (access && !mayPlan(access.role)) redirect(`/${slug}/roster` as Route);
}
