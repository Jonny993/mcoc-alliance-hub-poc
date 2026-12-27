import { expect, test } from "@playwright/test";

import { allianceUrl } from "./alliance-url";

test("the bell leads to the notifications", async ({ page }) => {
  await page.goto(await allianceUrl(page, "war"));
  await page.getByRole("link", { name: /^Notifications/ }).click();
  await expect(page).toHaveURL(/\/notifications$/);
  await expect(page.getByRole("heading", { level: 1, name: "Notifications" })).toBeVisible();
});

test("a notification that is not of the visitor is not opened", async ({ page }) => {
  await page.goto("/notifications/1");
  await expect(page).toHaveURL(/\/(notifications|login\?next=.*)$/);
});

test("the attack reminders are sent only to who knows the secret", async ({ request }) => {
  const response = await request.post("/api/reminders/attack", {
    headers: { authorization: "Bearer wrong" },
  });
  // 503 where the secret is not set.
  expect([401, 503]).toContain(response.status());
});

test("the service worker is always fetched again and leaves the network alone", async ({
  request,
}) => {
  const response = await request.get("/sw.js");
  expect(response.ok()).toBe(true);
  expect(response.headers()["cache-control"]).toMatch(/max-age=0|no-cache|no-store/);
  expect(await response.text()).not.toContain('addEventListener("fetch"');
});
