import { expect, test } from "@playwright/test";

test("roster page shows a roster, an empty state or a clear error", async ({ page }) => {
  await page.goto("/roster");
  await expect(page.getByRole("heading", { level: 1, name: "Roster" })).toBeVisible();

  // Depending on the database: no alliance yet, an empty or filled roster, or no database.
  await expect(
    page
      .getByText("A roster belongs to a member of the alliance")
      .or(page.getByText("This roster is empty"))
      .or(page.getByRole("button", { name: "Add champion" }))
      .or(page.locator('[data-slot="champion-card"]').first())
      .or(page.getByText("The roster is not available")),
  ).toBeVisible();
});

test("roster is reachable from the navigation", async ({ page }) => {
  await page.goto("/war");
  await page
    .getByRole("navigation", { name: "Main" })
    .locator("visible=true")
    .getByRole("link", { name: "Roster" })
    .click();
  await expect(page).toHaveURL(/\/roster$/);
});
