import "server-only";

import { accounts, sessions, users, verifications } from "@mcoc/db/schema";
import { betterAuth, type BetterAuthPlugin } from "better-auth";
import { APIError } from "better-auth/api";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { telegram } from "better-auth-telegram";

import { hasDisabledPlayer } from "@/features/alliance/disabled-player";

import { db } from "./db";
import { serverEnv } from "./env";
import { lineProfileToUser } from "./line-profile";
import { followsLocalHost, localHostPatterns } from "./local-network";

export const authProviderIds = ["google", "discord", "telegram", "line"] as const;
export type AuthProviderId = (typeof authProviderIds)[number];

/** The sign-in methods whose credentials are set in the environment. */
export function enabledProviders(env = serverEnv()): AuthProviderId[] {
  const enabled: AuthProviderId[] = [];
  if (env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET) enabled.push("google");
  if (env.DISCORD_CLIENT_ID && env.DISCORD_CLIENT_SECRET) enabled.push("discord");
  if (env.TELEGRAM_CLIENT_ID && env.TELEGRAM_CLIENT_SECRET) enabled.push("telegram");
  if (env.LINE_CLIENT_ID && env.LINE_CLIENT_SECRET) enabled.push("line");
  return enabled;
}

/** Sign-in works only with a secret and at least one provider. */
export function authEnabled(env = serverEnv()): boolean {
  return Boolean(env.BETTER_AUTH_SECRET) && enabledProviders(env).length > 0;
}

/**
 * Without any sign-in configured, local development runs fully open (hub admin), so the app and
 * the seed scripts work out of the box. Never applies on Vercel, even when the variables are
 * missing. `LOCAL_OPEN_ACCESS` covers production builds run locally, as the end-to-end tests do.
 */
export function localOpenMode(env = serverEnv()): boolean {
  if (authEnabled(env) || env.VERCEL_ENV) return false;
  return env.NODE_ENV !== "production" || env.LOCAL_OPEN_ACCESS === "true";
}

function createAuth() {
  const env = serverEnv();
  return betterAuth({
    appName: "MCOC Alliance Hub",
    ...(followsLocalHost(env)
      ? { baseURL: { allowedHosts: localHostPatterns, protocol: "http" as const } }
      : env.BETTER_AUTH_URL
        ? { baseURL: env.BETTER_AUTH_URL }
        : {}),
    ...(env.BETTER_AUTH_SECRET ? { secret: env.BETTER_AUTH_SECRET } : {}),
    // The Neon HTTP driver has no transactions.
    database: drizzleAdapter(db(), {
      provider: "pg",
      transaction: false,
      schema: { user: users, session: sessions, account: accounts, verification: verifications },
    }),
    // Social sign-in only: there is no email service (no domain), so no password or magic link.
    emailAndPassword: { enabled: false },
    // Connecting a second method is done while signed in, from Settings. Telegram and LINE only
    // have a placeholder address, unique to the account, so it can never match anybody else.
    account: {
      accountLinking: { trustedProviders: ["telegram-oidc", "line"], allowDifferentEmails: true },
    },
    // Only offered on the welcome page, to drop a double profile; it asks a recent sign-in.
    // Refused for the player of a removed member: deleting the account would cut it from their data.
    user: {
      deleteUser: {
        enabled: true,
        beforeDelete: async (user) => {
          if (await hasDisabledPlayer(user.id)) {
            throw new APIError("BAD_REQUEST", { message: "This profile cannot be deleted." });
          }
        },
      },
    },
    socialProviders: {
      ...(env.DISCORD_CLIENT_ID && env.DISCORD_CLIENT_SECRET
        ? { discord: { clientId: env.DISCORD_CLIENT_ID, clientSecret: env.DISCORD_CLIENT_SECRET } }
        : {}),
      ...(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
        ? { google: { clientId: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET } }
        : {}),
      ...(env.LINE_CLIENT_ID && env.LINE_CLIENT_SECRET
        ? {
            line: {
              clientId: env.LINE_CLIENT_ID,
              clientSecret: env.LINE_CLIENT_SECRET,
              disableDefaultScope: true,
              scope: ["openid", "profile"],
              mapProfileToUser: lineProfileToUser,
            },
          }
        : {}),
    },
    plugins: [
      ...(env.TELEGRAM_CLIENT_ID && env.TELEGRAM_CLIENT_SECRET
        ? [
            // The plugin's types do not fit `exactOptionalPropertyTypes`; the shape is the same.
            telegram({
              loginWidget: false,
              oidc: {
                enabled: true,
                clientId: env.TELEGRAM_CLIENT_ID,
                clientSecret: env.TELEGRAM_CLIENT_SECRET,
              },
            }) as unknown as BetterAuthPlugin,
          ]
        : []),
      nextCookies(),
    ],
  });
}

let instance: ReturnType<typeof createAuth> | undefined;

/** The Better Auth server instance, created on first use. */
export function auth() {
  instance ??= createAuth();
  return instance;
}
