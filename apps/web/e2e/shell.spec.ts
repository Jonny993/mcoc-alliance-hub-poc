import { expect, test } from "@playwright/test";

import { allianceUrl } from "./alliance-url";

test("navigation reaches a section and marks it as current", async ({ page, isMobile }) => {
  await page.goto(await allianceUrl(page, "war"));
  const nav = page.getByRole("navigation", { name: "Main" }).locator("visible=true");
  await expect(nav).toHaveCount(1);

  await nav.getByRole("link", { name: "Roster" }).click();
  await expect(page).toHaveURL(/\/roster$/);
  await expect(page.getByRole("heading", { level: 1, name: "Roster" })).toBeVisible();
  await expect(nav.getByRole("link", { name: "Roster" })).toHaveAttribute("aria-current", "page");

  if (isMobile) {
    await nav.getByRole("link", { name: "More" }).click();
    await page.getByRole("link", { name: "Champions" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Champions" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "More" })).toHaveAttribute("aria-current", "page");
  }
});

test("settings show which build is running", async ({ page }) => {
  await page.goto("/settings");
  await expect(page.getByText(/^Build: .+ \d{2}:\d{2}/)).toBeVisible();
});

test("the chosen theme is applied and kept after a reload", async ({ page }) => {
  await page.goto("/settings");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "cosmic-dark");

  await expect(page.getByRole("radio", { name: /Clean Ops · Light/ })).toBeEnabled();
  await page.getByText("Clean Ops · Light").click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "clean-light");

  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "clean-light");
  await expect(page.getByRole("radio", { name: /Clean Ops · Light/ })).toBeChecked();
});

test("a theme cannot be chosen before the page is ready", async ({ page }) => {
  // Hold the scripts back, as on a slow phone.
  let release = () => {};
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/_next/static/**/*.js", async (route) => {
    await held;
    await route.continue();
  });

  await page.goto("/settings", { waitUntil: "commit" });
  const theme = page.getByRole("radio", { name: /Clean Ops · Light/ });
  await expect(theme).toBeDisabled();
  release();

  await expect(theme).toBeEnabled();
  await page.getByText("Clean Ops · Light").click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "clean-light");
});
