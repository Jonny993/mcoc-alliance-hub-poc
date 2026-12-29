import "server-only";

import type { Route } from "next";

import { hasSeen, ONBOARDING_TOUR } from "./flags";

/**
 * Where an alliance opens: the war plan, except for somebody who has not seen the tour yet. They
 * start on the roster, where the tour begins and where the first thing to do is.
 */
export async function landingPath(slug: string): Promise<Route> {
  return `/${slug}/${(await hasSeen(ONBOARDING_TOUR)) ? "war" : "roster"}` as Route;
}
