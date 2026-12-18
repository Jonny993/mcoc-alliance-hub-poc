import "server-only";

import { serverEnv } from "@/lib/env";

/**
 * Plans can be edited locally and on preview deployments (behind Vercel login). Production stays
 * read-only until accounts and alliance roles exist (M4): there is no sign-in yet.
 */
export function canEditPlans(): boolean {
  return serverEnv().VERCEL_ENV !== "production";
}
