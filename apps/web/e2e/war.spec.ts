import { expect, test } from "@playwright/test";

// With a real database (CI), the war plan must render and the node panel must open.
const withDatabase = process.env.E2E_EXPECT_HEALTHY === "1";

test("war plan shows the map, the empty state or a clear error", async ({ page }) => {
  await page.goto("/war");
  await expect(page.getByRole("heading", { level: 1, name: "War plan" })).toBeVisible();
  await expect(
    page
      .locator("[data-war-map]")
      .or(page.getByText("No war plan yet"))
      .or(page.getByText("The war plan is not available right now")),
  ).toBeVisible();
});

test("the classic map has 50 nodes and a node opens its panel", async ({ page }) => {
  test.skip(!withDatabase, "needs the database");

  await page.goto("/war");
  const empty = page.getByText("No war plan yet");
  if (await empty.isVisible()) {
    const create = page.getByRole("button", { name: "Create the first plan" });
    test.skip(!(await create.isVisible()), "read-only environment without plans");
    await create.click();
  }

  const map = page.locator("[data-war-map]");
  await expect(map).toBeVisible();
  await expect(map.locator("[data-node]")).toHaveCount(50);
  for (const section of ["Boss", "Diamonds", "Islands", "Step 2", "Step 1"]) {
    await expect(map.getByRole("region", { name: section })).toBeVisible();
  }

  await map.locator('[data-node="50"]').click();
  const panel = page.getByRole("dialog", { name: "Node 50" });
  await expect(panel).toBeVisible();
  await expect(page).toHaveURL(/node=50/);
  await expect(panel.getByText("Defender")).toBeVisible();
  await expect(panel.getByText("Attacker")).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  await expect(page).not.toHaveURL(/node=/);
});

test("battlegroup tabs switch the map", async ({ page }) => {
  test.skip(!withDatabase, "needs the database");
  await page.goto("/war");
  const tabs = page.getByRole("navigation", { name: "Battlegroups" });
  test.skip(!(await tabs.isVisible()), "no plan yet");
  await tabs.getByRole("link", { name: /BG2/ }).click();
  await expect(page).toHaveURL(/bg=2/);
  await expect(tabs.getByRole("link", { name: /BG2/ })).toHaveAttribute("aria-current", "page");
});
