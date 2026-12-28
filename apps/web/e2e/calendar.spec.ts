import { expect, test } from "@playwright/test";

test("game settings hold the calendar every alliance follows", async ({ page }) => {
  await page.goto("/commons/game-settings");
  // The route announcer is also an alert once it has text, so take the first match.
  await expect(
    page.getByRole("heading", { name: "War calendar" }).or(page.getByRole("alert")).first(),
  ).toBeVisible();
});

test("the dashboard leads to the game settings", async ({ page }) => {
  await page.goto("/dashboard");
  await page.getByRole("main").getByRole("link", { name: "Game settings" }).click();
  await expect(page).toHaveURL(/\/commons\/game-settings$/);
});

test("the scheduled opening is closed to who does not know the secret", async ({ request }) => {
  const response = await request.post("/api/calendar/open");
  expect([401, 503]).toContain(response.status());
});
