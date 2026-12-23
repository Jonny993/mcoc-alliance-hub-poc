import { expect, test, type Page } from "@playwright/test";

import { allianceUrl } from "./alliance-url";

/** Slows the page data of every client-side navigation, so the loader has time to be seen. */
async function slowNavigations(page: Page) {
  await page.route(/_rsc=/, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1500));
    await route.continue();
  });
}

test("the page loader shows, at full size, when a menu link is followed", async ({
  page,
  isMobile,
}) => {
  await page.goto(await allianceUrl(page, "roster"));
  await slowNavigations(page);

  const nav = page.getByRole("navigation", { name: "Main" }).locator("visible=true");
  if (isMobile) await nav.getByRole("link", { name: "Defense" }).click();
  else await nav.getByRole("link", { name: "War plan" }).click();

  const loader = page.locator("[data-slot=loader]");
  await expect(loader).toBeVisible();
  // The menu's icon rules once shrank the logo to 18px; it must stay the size of a loader.
  const logo = loader.locator("svg").first();
  await expect.poll(async () => (await logo.boundingBox())?.width ?? 0).toBeGreaterThanOrEqual(100);
  // It is drawn over the whole page, not inside the menu.
  const box = await loader.boundingBox();
  const viewport = page.viewportSize();
  expect(box?.width).toBeGreaterThanOrEqual((viewport?.width ?? 0) - 1);
  await expect(loader).toBeHidden({ timeout: 15_000 });
});
