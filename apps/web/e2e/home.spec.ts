import { expect, test } from "@playwright/test";

test("home is the list of alliances", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/hub$/);
  await expect(page).toHaveTitle(/My alliances · MCOC Alliance HUB/);
  await expect(page.getByText("Choose the alliance to enter.")).toBeVisible();
});

for (const path of ["/hub", "/war", "/roster", "/champions", "/more", "/settings"]) {
  test(`${path} fits the viewport without horizontal scroll`, async ({ page }) => {
    await page.goto(path);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
}
