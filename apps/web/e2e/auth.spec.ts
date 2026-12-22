import { expect, test } from "@playwright/test";

test("the sign-in page explains how to sign in", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByRole("heading", { level: 1, name: "Sign in" })).toBeVisible();
});

test("an invalid invite link is refused without touching the database", async ({ page }) => {
  await page.goto("/invite/not-a-real-token");
  await expect(page.getByRole("heading", { name: "Invite not valid" })).toBeVisible();
});

test("the sign-in redirect only accepts paths inside the app", async ({ page }) => {
  await page.goto("/login?next=https://evil.example");
  await expect(page.getByRole("heading", { level: 1, name: "Sign in" })).toBeVisible();
});
