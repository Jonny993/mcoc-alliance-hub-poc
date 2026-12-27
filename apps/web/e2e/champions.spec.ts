import { expect, test } from "@playwright/test";

// With a real database (CI after the import), the catalog must be complete and filterable.
const expectCatalog = process.env.E2E_EXPECT_HEALTHY === "1";

test("champions page shows the catalog or a clear error", async ({ page }) => {
  // The page shows 60 champions per page; ask for the whole catalog when it is imported.
  await page.goto(expectCatalog ? "/commons/champions?show=400" : "/commons/champions");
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

  await page.goto("/commons/champions");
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

  await page.goto("/commons/champions");
  await page.getByRole("searchbox", { name: "Search by name" }).fill("spider");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/q=spider/);
  const names = await page.locator('[data-slot="champion-card"] h3').allTextContents();
  expect(names.length).toBeGreaterThan(3);
  for (const name of names) expect(name.toLowerCase()).toContain("spider");
});

test("a card opens the champion details and Escape closes them", async ({ page }) => {
  test.skip(!expectCatalog, "needs the imported catalog");

  await page.goto("/commons/champions?class=cosmic");
  const first = page.locator('[data-slot="champion-card"] h3').first();
  const name = (await first.textContent()) ?? "";
  await first.click();

  const dialog = page.getByRole("dialog", { name });
  await expect(dialog).toBeVisible();
  await expect(page).toHaveURL(/champion=/);
  await expect(page).toHaveURL(/class=cosmic/);
  await expect(dialog.getByRole("navigation", { name: "Sections" })).toBeVisible();

  await dialog
    .getByRole("navigation", { name: "Other champions" })
    .getByRole("link")
    .last()
    .click();
  await expect(page.getByRole("dialog")).not.toHaveAccessibleName(name);

  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(page).not.toHaveURL(/champion=/);
});

test("a champion link opens the dialog directly", async ({ page }) => {
  test.skip(!expectCatalog, "needs the imported catalog");
  await page.goto("/commons/champions?champion=angela");
  await expect(page.getByRole("dialog", { name: "Angela" })).toBeVisible();
});

test("searches for a name typed before the page is ready", async ({ page }) => {
  // Hold the scripts back, as on a slow phone, until the name is in the field.
  let release = () => {};
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/_next/static/**/*.js", async (route) => {
    await held;
    await route.continue();
  });

  await page.goto("/commons/champions", { waitUntil: "commit" });
  await page.getByRole("searchbox", { name: "Search by name" }).fill("spider");
  release();

  await expect(page).toHaveURL(/q=spider/);
});
