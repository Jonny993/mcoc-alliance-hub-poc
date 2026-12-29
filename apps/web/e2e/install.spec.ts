import { expect, test } from "@playwright/test";

import { e2eBaseURL, seenTours } from "./seen-tours";

// A device that has never been asked to install (it has seen the tours: they would cover the page).
test.use({
  storageState: { cookies: [], origins: [{ origin: e2eBaseURL, localStorage: seenTours }] },
});

test.describe("installing the app", () => {
  test("asks once inside an alliance, then keeps a way back", async ({ page, isMobile }) => {
    // Desktop browsers only offer it through their own event, which tests do not get.
    test.skip(!isMobile, "phones only");
    // Not Settings: there the install card and the notification guide speak for themselves.
    await page.goto("/commons/champions");
    const sheet = page.getByRole("dialog", { name: "Install the app" });
    const icon = page.getByRole("button", { name: "Install the app" });
    await expect(icon).toBeVisible();
    // The prompt needs an alliance; without one there is still the icon and the Settings entry.
    if (
      await sheet.waitFor({ timeout: 5000 }).then(
        () => true,
        () => false,
      )
    ) {
      await page.keyboard.press("Escape");
      await page.reload();
      await expect(icon).toBeVisible();
      await page.waitForTimeout(3000);
      await expect(sheet).toBeHidden();
    }
    await page.goto("/settings");
    await page.getByRole("button", { name: "How to install" }).click();
    await expect(sheet).toBeVisible();
  });

  test("sends a chat app's browser to the real one", async ({ browser, baseURL }) => {
    const context = await browser.newContext({
      userAgent:
        "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Line/15.1.0",
    });
    const page = await context.newPage();
    await page.goto(`${baseURL}/invite/not-a-real-token`);
    await expect(page).toHaveURL(/openExternalBrowser=1/);
    await expect(page.getByRole("heading", { name: "Open in your browser" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Copy link" })).toBeVisible();
    await context.close();
  });
});
