import "server-only";

import { checkDatabase } from "@mcoc/db";

import { db } from "@/lib/db";
import { serverEnv } from "@/lib/env";

export type HealthReport = {
  status: "ok" | "degraded";
  version: string;
  commit: string;
  environment: string;
  checks: {
    database: { ok: boolean; latencyMs?: number; error?: string };
  };
  timestamp: string;
};

/** Collect the application health report. Never throws. */
export async function getHealthReport(): Promise<HealthReport> {
  const env = serverEnv();
  const database = await checkDatabase(db());

  return {
    status: database.ok ? "ok" : "degraded",
    version: env.APP_VERSION,
    commit: env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? "local",
    environment: env.VERCEL_ENV ?? env.NODE_ENV,
    checks: { database },
    timestamp: new Date().toISOString(),
  };
}
