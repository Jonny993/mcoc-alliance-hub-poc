import "server-only";

import { serverEnv } from "@/lib/env";

/**
 * The alliance can be edited locally and on preview deployments (behind Vercel login). Production
 * stays read-only until accounts and roles exist (M4): there is no sign-in yet.
 */
export function canManageAlliance(): boolean {
  return serverEnv().VERCEL_ENV !== "production";
}
