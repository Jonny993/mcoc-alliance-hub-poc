import "server-only";

/**
 * The alliance can be edited locally and on preview deployments (behind Vercel login). Production
 * stays read-only until accounts and roles exist (M4): there is no sign-in yet.
 */
export function canManageAlliance(): boolean {
  // Reads only VERCEL_ENV: validating the full server env here would break the build without DATABASE_URL (#110).
  return process.env.VERCEL_ENV !== "production";
}
