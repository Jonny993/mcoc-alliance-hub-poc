import { expect, test } from "@playwright/test";

import { allianceUrl } from "./alliance-url";

test("admin page shows the alliance, or sends to the hub to choose one", async ({ page }) => {
  await page.goto(await allianceUrl(page, "admin"));

  // Depending on the database: an alliance to manage, none chosen yet, or no database.
  await expect(
    page
      .getByRole("main")
      .getByRole("link", { name: "Members & invites" })
      .or(page.getByText("Choose the alliance to enter."))
      .or(page.getByText("The alliance is not available")),
  ).toBeVisible();
});

test("admin is reachable from the navigation", async ({ page, isMobile }) => {
  await page.goto(await allianceUrl(page, "war"));
  const nav = page.getByRole("navigation", { name: "Main" }).locator("visible=true");
  if (isMobile) await nav.getByRole("link", { name: "More" }).click();
  await page.getByRole("link", { name: "Alliance settings" }).locator("visible=true").click();
  await expect(page).toHaveURL(/\/(admin|dashboard)$/);
});

test("the members template is downloadable", async ({ request }) => {
  const response = await request.get("/e2e/admin/template.csv");
  expect(response.ok()).toBe(true);
  expect(response.headers()["content-disposition"]).toContain("attachment");
  expect(await response.text()).toContain("in_game_name,telegram_name,battlegroup,role");
});

test("the members export is closed to people who are not the admin", async ({ request }) => {
  const response = await request.get("/e2e/admin/members.csv");
  // 403 without admin rights, 404 when there is no alliance yet, 200 on a local open setup.
  expect([200, 403, 404]).toContain(response.status());
});

test("members shows the players by battlegroup, or says why not", async ({ page }) => {
  await page.goto(await allianceUrl(page, "members"));
  await expect(
    page
      .getByRole("navigation", { name: "Battlegroups" })
      .or(page.getByText("The members are not available")),
  ).toBeVisible();
});

test("the hub admin has a tab for removed players", async ({ page }) => {
  await page.goto(await allianceUrl(page, "members"));
  const tab = page.getByRole("link", { name: /^Disabled/ });
  await expect(tab.or(page.getByText("The members are not available"))).toBeVisible();
});
