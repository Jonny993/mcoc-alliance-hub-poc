import { describe, expect, it } from "vitest";

import { parseServerEnv } from "./env";

const validUrl = "postgresql://user:pass@ep-test.eu-central-1.aws.neon.tech/neondb";

describe("parseServerEnv", () => {
  it("accepts a minimal valid environment and applies defaults", () => {
    const env = parseServerEnv({ DATABASE_URL: validUrl });
    expect(env).toMatchObject({
      DATABASE_URL: validUrl,
      NODE_ENV: "development",
      APP_VERSION: "dev",
    });
  });

  it("lists every problem in a readable error", () => {
    expect(() => parseServerEnv({ NODE_ENV: "staging" })).toThrow(
      /Invalid environment variables:[\s\S]*NODE_ENV[\s\S]*DATABASE_URL: is required/,
    );
  });

  it("treats an empty ASSET_BASE_URL as unset and rejects a bad one", () => {
    expect(parseServerEnv({ DATABASE_URL: validUrl, ASSET_BASE_URL: "" }).ASSET_BASE_URL).toBe(
      undefined,
    );
    expect(() => parseServerEnv({ DATABASE_URL: validUrl, ASSET_BASE_URL: "nope" })).toThrow(
      /ASSET_BASE_URL/,
    );
  });

  it("rejects a non-PostgreSQL connection string", () => {
    expect(() => parseServerEnv({ DATABASE_URL: "https://example.com" })).toThrow(
      /DATABASE_URL: must be a PostgreSQL connection string/,
    );
  });

  it("keeps Vercel metadata when present", () => {
    const env = parseServerEnv({
      DATABASE_URL: validUrl,
      VERCEL_ENV: "preview",
      VERCEL_GIT_COMMIT_SHA: "abc1234def",
    });
    expect(env.VERCEL_ENV).toBe("preview");
    expect(env.VERCEL_GIT_COMMIT_SHA).toBe("abc1234def");
  });

  it("treats empty variables as missing and defaults the auth settings", () => {
    const env = parseServerEnv({ DATABASE_URL: validUrl, DISCORD_CLIENT_ID: "" });
    expect(env.DISCORD_CLIENT_ID).toBeUndefined();
    expect(env.ALLIANCE_CREATION_ENABLED).toBe(false);
  });

  it("rejects a short auth secret", () => {
    expect(() => parseServerEnv({ DATABASE_URL: validUrl, BETTER_AUTH_SECRET: "short" })).toThrow(
      /BETTER_AUTH_SECRET: must be at least 32 characters/,
    );
  });
});
