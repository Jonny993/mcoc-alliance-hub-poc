import { expect, test } from "@playwright/test";

test("home opens the war plan", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/war$/);
  await expect(page).toHaveTitle(/War plan · MCOC Alliance Hub/);
  await expect(page.getByRole("heading", { level: 1, name: "War plan" })).toBeVisible();
});

for (const path of ["/war", "/roster", "/champions", "/more", "/settings"]) {
  test(`${path} fits the viewport without horizontal scroll`, async ({ page }) => {
    await page.goto(path);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
}
