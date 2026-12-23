import { expect, test } from "@playwright/test";

import { allianceUrl } from "./alliance-url";

test("home is the list of alliances", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page).toHaveTitle(/My alliances · MCOC Alliance HUB/);
  await expect(page.getByText("Choose the alliance to enter.")).toBeVisible();
});

for (const path of ["/dashboard", "/commons/champions", "/more", "/settings", "war", "roster"]) {
  test(`${path} fits the viewport without horizontal scroll`, async ({ page }) => {
    await page.goto(path.startsWith("/") ? path : await allianceUrl(page, path));
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
}
