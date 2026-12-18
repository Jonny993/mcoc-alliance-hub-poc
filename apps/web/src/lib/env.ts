import "server-only";

import { z } from "zod";

const serverEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z
    .string({ error: "is required" })
    .url("must be a valid URL")
    .refine((value) => /^postgres(ql)?:\/\//.test(value), "must be a PostgreSQL connection string"),
  /**
   * Base URL of the champion portraits and class icons (`<base>/champions/<slug>.webp`,
   * `<base>/classes/<class>.svg`). Defaults to the local `/assets` route.
   */
  ASSET_BASE_URL: z
    .string()
    .url("must be a valid URL")
    .or(z.literal("").transform(() => undefined))
    .optional(),
  /** Release version, set by the deployment (falls back to "dev"). */
  APP_VERSION: z.string().default("dev"),
  /** Git commit of the deployment; Vercel provides VERCEL_GIT_COMMIT_SHA. */
  VERCEL_GIT_COMMIT_SHA: z.string().optional(),
  /** Vercel environment: production, preview or development. */
  VERCEL_ENV: z.enum(["production", "preview", "development"]).optional(),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

/** Format validation issues as "NAME: message" lines. */
export function formatEnvIssues(error: z.ZodError): string {
  return error.issues.map((issue) => `  - ${issue.path.join(".")}: ${issue.message}`).join("\n");
}

/** Parse and validate environment variables. Throws a readable error. */
export function parseServerEnv(source: Record<string, string | undefined>): ServerEnv {
  const result = serverEnvSchema.safeParse(source);
  if (!result.success) {
    throw new Error(`Invalid environment variables:\n${formatEnvIssues(result.error)}`);
  }
  return result.data;
}

let cached: ServerEnv | undefined;

/** Validated server environment, parsed once per process. */
export function serverEnv(): ServerEnv {
  cached ??= parseServerEnv(process.env);
  return cached;
}
