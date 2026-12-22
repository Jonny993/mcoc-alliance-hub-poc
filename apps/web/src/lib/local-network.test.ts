import { describe, expect, it } from "vitest";

import { followsLocalHost } from "./local-network";

describe("followsLocalHost", () => {
  const dev = { NODE_ENV: "development", BETTER_AUTH_URL: "http://localhost:3000" };

  it("follows the request in local development", () => {
    expect(followsLocalHost(dev)).toBe(true);
    expect(followsLocalHost({ NODE_ENV: "development" })).toBe(true);
  });

  it("keeps the configured address anywhere else", () => {
    expect(followsLocalHost({ ...dev, NODE_ENV: "production" })).toBe(false);
    expect(followsLocalHost({ ...dev, VERCEL_ENV: "preview" })).toBe(false);
    expect(followsLocalHost({ ...dev, BETTER_AUTH_URL: "https://hub.example.com" })).toBe(false);
  });
});
