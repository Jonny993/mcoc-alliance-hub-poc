/**
 * Back up the production database before a release (CI only, on main).
 *
 * Usage: pnpm --filter @mcoc/db db:backup
 */
import { backupBeforeRelease } from "../src/backup/neon-backup.ts";

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    console.error(`${name} is required: no backup, no release.`);
    process.exit(1);
  }
  return value;
}

await backupBeforeRelease({
  apiKey: required("NEON_API_KEY"),
  projectId: required("NEON_PROJECT_ID"),
  branchId: required("NEON_BRANCH_ID"),
  databaseUrl: required("DATABASE_URL"),
  commitSha: required("GITHUB_SHA"),
  runId: required("GITHUB_RUN_ID"),
});
