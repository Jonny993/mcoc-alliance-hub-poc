import { describe, expect, it } from "vitest";

import { createDatabase } from "./client";

describe("createDatabase", () => {
  it("rejects a missing connection string", () => {
    expect(() => createDatabase(undefined)).toThrow(/DATABASE_URL is required/);
  });

  it("rejects an invalid URL", () => {
    expect(() => createDatabase("not-a-url")).toThrow(/must be a valid URL/);
  });

  it("rejects a non-PostgreSQL URL", () => {
    expect(() => createDatabase("mysql://user@host/db")).toThrow(/PostgreSQL connection string/);
  });

  it("creates a client for a PostgreSQL URL without connecting", () => {
    const db = createDatabase("postgresql://user:pass@ep-test.eu-central-1.aws.neon.tech/neondb");
    expect(db).toBeDefined();
  });
});
