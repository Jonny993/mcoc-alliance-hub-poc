import "server-only";

/**
 * Who may plan the war defense. Once accounts exist (M4) only officers and the alliance admin may;
 * members read. Until then it follows the rule of `/admin`: open locally and on preview
 * deployments (behind Vercel login), read-only in production. Every action goes through this
 * function, so the rule changes in one place.
 */
export function canPlanDefense(): boolean {
  // Reads only VERCEL_ENV: validating the full server env here would break the build without DATABASE_URL (#110).
  return process.env.VERCEL_ENV !== "production";
}
