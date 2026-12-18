import { expect, test } from "@playwright/test";

test("admin page shows the alliance or the form to create it", async ({ page }) => {
  await page.goto("/admin");
  await expect(page.getByRole("heading", { level: 1, name: "Admin" })).toBeVisible();

  // Depending on the database: no alliance yet, an existing one, or an unreachable database.
  await expect(
    page
      .getByRole("heading", { name: "Create the alliance" })
      .or(page.getByRole("heading", { name: "Battlegroup 1" }))
      .or(page.getByText("The alliance is not available")),
  ).toBeVisible();
});

test("admin is reachable from the navigation", async ({ page, isMobile }) => {
  await page.goto("/war");
  const nav = page.getByRole("navigation", { name: "Main" }).locator("visible=true");
  if (isMobile) await nav.getByRole("link", { name: "More" }).click();
  await page.getByRole("link", { name: "Admin" }).locator("visible=true").click();
  await expect(page).toHaveURL(/\/admin$/);
});

test("the members template is downloadable", async ({ request }) => {
  const response = await request.get("/admin/template.csv");
  expect(response.ok()).toBe(true);
  expect(response.headers()["content-disposition"]).toContain("attachment");
  expect(await response.text()).toContain("in_game_name,telegram_name,battlegroup,role");
});
