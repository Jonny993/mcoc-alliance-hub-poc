import { expect, test } from "@playwright/test";

// With a real database (CI after the import), there are champions with recommended relics.
const expectCatalog = process.env.E2E_EXPECT_HEALTHY === "1";

test("the arrow leads back to the champion card after following its relic", async ({ page }) => {
  test.skip(!expectCatalog, "needs the imported catalog");
  await page.goto("/commons/champions?class=science&champion=hulk");
  const card = page.getByRole("dialog");
  const back = page.getByRole("button", { name: "Back" });
  await expect(card).toBeVisible();
  await expect(back).toHaveCount(0);

  const relic = card.getByRole("button", { name: /: show details$/ }).first();
  await relic.scrollIntoViewIfNeeded();
  await relic.click();
  const body = card.locator('[data-slot="details-body"]');
  const top = await body.evaluate((element) => element.scrollTop);
  await page.getByRole("link", { name: "Relic details" }).click();
  await expect(page).toHaveURL(/\/commons\/relics\?relic=/);
  // The card can still be closing (mobile-safari): it covers the arrow until it is gone.
  await expect(card).toBeHidden();

  await back.click();
  await expect(page).toHaveURL(/champion=hulk/);
  await expect(page).toHaveURL(/class=science/);
  await expect.poll(() => body.evaluate((element) => element.scrollTop)).toBe(top);
  await expect(back).toHaveCount(0);
});

test("a section opened from the menu has no arrow", async ({ page }) => {
  await page.goto("/commons/champions");
  await expect(page.getByRole("heading", { level: 1, name: "Champions" })).toBeVisible();
  await page.goto("/settings");
  await expect(page.getByRole("button", { name: "Back" })).toHaveCount(0);
});
