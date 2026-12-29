import { expect, test } from "@playwright/test";

import { allianceUrl } from "./alliance-url";

test("roster page shows a roster, an empty state or a clear error", async ({ page }) => {
  await page.goto(await allianceUrl(page, "roster"));
  await expect(page.getByRole("heading", { level: 1, name: "Roster" })).toBeVisible();

  // Depending on the database: no alliance yet, an empty or filled roster, or no database.
  // One expectation on the main landmark: a filled roster shows several of these at once,
  // which makes a combined locator ambiguous.
  await expect(page.getByRole("main")).toContainText(
    /A roster belongs to a member of the alliance|This roster is empty|Add champion|The roster is not available/,
  );
});

test("roster is reachable from the navigation", async ({ page }) => {
  await page.goto(await allianceUrl(page, "war"));
  await page
    .getByRole("navigation", { name: "Main" })
    .locator("visible=true")
    .getByRole("link", { name: "Roster" })
    .click();
  await expect(page).toHaveURL(/\/roster$/);
});

test("the roster offers to import champions from screenshots", async ({ page }) => {
  await page.goto(await allianceUrl(page, "roster"));
  const addMenu = page.getByRole("button", { name: "Add champion(s)" });
  // Only shown when there is an editable roster (a database with an alliance and members).
  if (!(await addMenu.isVisible())) return;
  await addMenu.click();
  await page.getByRole("menuitem", { name: "Import Battlegrounds Deck screenshots" }).click();
  const dialog = page.getByRole("dialog", { name: "Import your Battlegrounds Deck" });
  await expect(dialog).toBeVisible();
  // The first time, the tutorial comes before the choice of files.
  const next = dialog.getByRole("button", { name: "Next" });
  while (await next.isVisible()) await next.click();
  const done = dialog.getByRole("button", { name: "Ok, I know how" });
  if (await done.isVisible()) await done.click();
  await expect(dialog.getByText("not uploaded and not stored")).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Choose screenshots" })).toBeVisible();
});

test("choosing a member stays in the alliance of the address", async ({ page, context }) => {
  const address = await allianceUrl(page, "roster");
  await page.goto(address);
  const select = page.getByRole("combobox", { name: "Member" });
  // Only shown with a database that has an alliance with members.
  if (!(await select.isVisible())) return;
  const last = await select.locator("option").last().getAttribute("value");
  // Nothing remembered: the address alone must say which alliance it is.
  await context.clearCookies({ name: "alliance" });
  await select.selectOption(last!);
  await expect(page).toHaveURL(`${address}?member=${last}`);
});
