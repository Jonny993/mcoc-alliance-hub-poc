import { expect, test } from "@playwright/test";

test("home page shows the app name", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/MCOC Alliance Hub/);
  await expect(page.getByRole("heading", { level: 1, name: "MCOC Alliance Hub" })).toBeVisible();
});

test("home page fits the viewport without horizontal scroll", async ({ page }) => {
  await page.goto("/");
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});
