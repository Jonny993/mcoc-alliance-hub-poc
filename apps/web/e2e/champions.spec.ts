import { expect, test } from "@playwright/test";

// With a real database (CI after the import), the catalog must be complete and filterable.
const expectCatalog = process.env.E2E_EXPECT_HEALTHY === "1";

test("champions page shows the catalog or a clear error", async ({ page }) => {
  await page.goto("/champions");
  await expect(page.getByRole("heading", { level: 1, name: "Champions" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Filter by class" })).toBeVisible();

  const cards = page.locator('[data-slot="champion-card"]');
  if (expectCatalog) {
    expect(await cards.count()).toBeGreaterThanOrEqual(300);
  } else {
    await expect(
      cards.first().or(page.getByText("The champion catalog is not available")),
    ).toBeVisible();
  }
});

test("filters by class and searches by name", async ({ page }) => {
  test.skip(!expectCatalog, "needs the imported catalog");

  await page.goto("/champions");
  await page
    .getByRole("navigation", { name: "Filter by class" })
    .getByRole("link", { name: /Mystic/ })
    .click();
  await expect(page).toHaveURL(/class=mystic/);
  const classes = await page
    .locator('[data-slot="champion-card"]')
    .evaluateAll((nodes) => nodes.map((node) => node.getAttribute("data-class")));
  expect(classes.length).toBeGreaterThan(20);
  expect(new Set(classes)).toEqual(new Set(["mystic"]));

  await page.goto("/champions");
  await page.getByRole("searchbox", { name: "Search by name" }).fill("spider");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/q=spider/);
  const names = await page.locator('[data-slot="champion-card"] h3').allTextContents();
  expect(names.length).toBeGreaterThan(3);
  for (const name of names) expect(name.toLowerCase()).toContain("spider");
});
