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
  /** Git branch of the deployment; Vercel provides VERCEL_GIT_COMMIT_REF. */
  VERCEL_GIT_COMMIT_REF: z.string().optional(),
  /** Vercel environment: production, preview or development. */
  VERCEL_ENV: z.enum(["production", "preview", "development"]).optional(),
  /** Public address of the app (OAuth callbacks, invite links), e.g. https://example.vercel.app. */
  BETTER_AUTH_URL: z.string().url("must be a valid URL").optional(),
  /** Signs sessions. At least 32 characters; generate with `openssl rand -base64 32`. */
  BETTER_AUTH_SECRET: z.string().min(32, "must be at least 32 characters").optional(),
  DISCORD_CLIENT_ID: z.string().min(1).optional(),
  DISCORD_CLIENT_SECRET: z.string().min(1).optional(),
  GOOGLE_CLIENT_ID: z.string().min(1).optional(),
  GOOGLE_CLIENT_SECRET: z.string().min(1).optional(),
  /** Channel ID and secret of a LINE Login channel. */
  LINE_CLIENT_ID: z.string().min(1).optional(),
  LINE_CLIENT_SECRET: z.string().min(1).optional(),
  /** Client ID and secret of the bot's "Log In With Telegram" (OpenID Connect) page in BotFather. */
  TELEGRAM_CLIENT_ID: z.string().min(1).optional(),
  TELEGRAM_CLIENT_SECRET: z.string().min(1).optional(),
  /** Comma-separated verified emails of the hub admins (Google or Discord accounts). */
  HUB_ADMIN_EMAILS: z.string().optional(),
  /**
   * Key pair of the push notifications (`web-push generate-vapid-keys`). Without both, or with a
   * wrong one, push is off and the in-app list still works.
   */
  VAPID_PUBLIC_KEY: z.string().optional(),
  VAPID_PRIVATE_KEY: z.string().optional(),
  /** Lets the scheduled workflow ask for the attack reminders. Without it nobody is reminded. */
  REMINDER_SECRET: z.string().min(32, "must be at least 32 characters").optional(),
  /** Lets a production build outside Vercel run without sign-in (end-to-end tests). */
  LOCAL_OPEN_ACCESS: z.enum(["true", "false"]).optional(),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

/** Format validation issues as "NAME: message" lines. */
export function formatEnvIssues(error: z.ZodError): string {
  return error.issues.map((issue) => `  - ${issue.path.join(".")}: ${issue.message}`).join("\n");
}

/** Parse and validate environment variables. Throws a readable error. */
export function parseServerEnv(source: Record<string, string | undefined>): ServerEnv {
  // Variables left empty (for example unset on Vercel) count as missing.
  const present = Object.fromEntries(Object.entries(source).filter(([, value]) => value !== ""));
  const result = serverEnvSchema.safeParse(present);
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
