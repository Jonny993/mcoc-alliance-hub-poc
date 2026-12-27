import { expect, test } from "@playwright/test";

// With a real database (CI after the import), the catalog must be complete and filterable.
const expectCatalog = process.env.E2E_EXPECT_HEALTHY === "1";

test("relics page shows the catalog or a clear error", async ({ page }) => {
  await page.goto("/commons/relics?show=400");
  await expect(page.getByRole("heading", { level: 1, name: "Relics" })).toBeVisible();
  const cards = page.locator('[data-slot="champion-card"]');
  if (expectCatalog) expect(await cards.count()).toBeGreaterThanOrEqual(140);
  else
    await expect(
      cards.first().or(page.getByText("The relic catalog is not available")),
    ).toBeVisible();
});

test("filters relics by class and type", async ({ page }) => {
  test.skip(!expectCatalog, "needs the imported catalog");
  await page.goto("/commons/relics");
  await page
    .getByRole("navigation", { name: "Filter by class" })
    .getByRole("link", { name: /Mystic/ })
    .click();
  await expect(page).toHaveURL(/class=mystic/);

  const toggle = page.getByRole("button", { name: /Filters & sort/ });
  if (await toggle.isVisible()) await toggle.click();
  await page
    .getByRole("navigation", { name: "Filter by type" })
    .getByRole("link", { name: /Battlecast/ })
    .click();
  await expect(page).toHaveURL(/type=Battlecast/);
  const names = await page.locator('[data-slot="champion-card"] h3').allTextContents();
  expect(names.length).toBeGreaterThan(2);
  for (const name of names) expect(name).toContain("Battlecast");
  // One ability and two attributes each.
  for (const boosts of await page.getByRole("list", { name: "Effects" }).all())
    await expect(boosts.getByRole("listitem")).toHaveCount(3);
});

test("a relic leads to its champions, and a champion back to its relics", async ({ page }) => {
  test.skip(!expectCatalog, "needs the imported catalog");
  await page.goto("/commons/relics?q=hulk+battlecast");
  await page.locator('[data-slot="champion-card"] h3', { hasText: /^Hulk Battlecast$/ }).click();
  const relic = page.getByRole("dialog", { name: "Hulk Battlecast" });
  await expect(relic).toBeVisible();

  const champion = relic.getByRole("list", { name: "First choice for" }).getByRole("link").first();
  const name = ((await champion.textContent()) ?? "").replace(/^[A-Z]{1,2}(?=[A-Z])/, "");
  await champion.click();
  await expect(page).toHaveURL(/\/commons\/champions\?champion=/);
  await expect(page.getByRole("dialog", { name })).toBeVisible();

  // A card the pointer has just left can still be fading out: take the link of the open one.
  const relicLink = page
    .locator('[data-state="open"]')
    .getByRole("link", { name: "Relic details" });
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Hulk Battlecast: show details" })
    .click();
  await relicLink.click();
  await expect(page.getByRole("dialog", { name: "Hulk Battlecast" })).toBeVisible();

  // The small icons beside the picture lead there too.
  await page.goBack();
  await page
    .getByRole("list", { name: "Recommended relics" })
    .getByRole("button", { name: /: show what it does$/ })
    .first()
    .click();
  await relicLink.click();
  await expect(page).toHaveURL(/\/commons\/relics\?relic=\d+/);
});
