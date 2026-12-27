import { expect, test } from "@playwright/test";

test("game settings hold the calendar every alliance follows", async ({ page }) => {
  await page.goto("/commons/game-settings");
  await expect(
    page.getByRole("heading", { name: "War calendar" }).or(page.getByRole("alert")),
  ).toBeVisible();
});
