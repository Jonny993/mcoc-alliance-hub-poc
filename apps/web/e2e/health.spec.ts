import { expect, test } from "@playwright/test";

// API checks do not depend on the device: run them once.
test.skip(({ browserName, isMobile }) => browserName !== "chromium" || isMobile, "API test");

test("health endpoint reports status and security headers", async ({ request }) => {
  const response = await request.get("/api/health");
  const body = (await response.json()) as {
    status: "ok" | "degraded";
    checks: { database: { ok: boolean } };
  };

  expect(response.status()).toBe(body.status === "ok" ? 200 : 503);
  expect(body.status === "ok").toBe(body.checks.database.ok);
  if (process.env.E2E_EXPECT_HEALTHY === "1") {
    expect(body.status).toBe("ok");
  }

  const headers = response.headers();
  expect(headers["cache-control"]).toContain("no-store");
  expect(headers["x-frame-options"]).toBe("DENY");
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["x-powered-by"]).toBeUndefined();
});
