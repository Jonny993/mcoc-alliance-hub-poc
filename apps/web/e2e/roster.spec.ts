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

test("the roster offers to import champions from screenshots", async ({ page }) => {
  await page.goto("/roster");
  const addMenu = page.getByRole("button", { name: "Add champion(s)" });
  // Only shown when there is an editable roster (a database with an alliance and members).
  if (!(await addMenu.isVisible())) return;
  await addMenu.click();
  await page.getByRole("menuitem", { name: "Import from screenshots" }).click();
  const dialog = page.getByRole("dialog", { name: "Import from screenshots" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText("not uploaded and not stored")).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Choose screenshots" })).toBeVisible();
});
