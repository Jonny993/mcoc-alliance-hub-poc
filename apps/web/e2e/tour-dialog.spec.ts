import { expect, test } from "@playwright/test";

import { e2eBaseURL } from "./seen-tours";

const expectCatalog = process.env.E2E_EXPECT_HEALTHY === "1";

// A device that has seen no tour (the install prompt is out of the way).
test.use({
  storageState: {
    cookies: [],
    origins: [{ origin: e2eBaseURL, localStorage: [{ name: "mcoc-install-asked", value: "1" }] }],
  },
});

test("a tour waits for a detail dialog opened by a link, then starts", async ({ page }) => {
  test.skip(!expectCatalog, "needs the imported catalog");
  await page.goto("/commons/champions?champion=angela");
  await expect(page.getByRole("dialog", { name: "Angela" })).toBeVisible();
  // Long enough for the tour to have started if it did not wait.
  await page.waitForTimeout(2500);
  await expect(page.locator(".driver-popover")).toHaveCount(0);

  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: "Angela" })).toBeHidden();
  await expect(page.locator(".driver-popover")).toBeVisible();
});
