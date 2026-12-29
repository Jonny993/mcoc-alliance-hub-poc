import { resolve } from "node:path";

import { defineConfig, devices } from "@playwright/test";

import { tourFlag, tourIds } from "./src/features/guide/tours";

// The app under test reads the repository-root .env: look at the same database it would use.
try {
  process.loadEnvFile(resolve(import.meta.dirname, "../../.env"));
} catch {
  // No root .env file: rely on the environment.
}
// Test runs use up Neon's Free allowances and can stop a database for weeks.
const target = [process.env.DATABASE_URL, process.env.E2E_BASE_URL].join(" ");
if (/\.neon\.tech|mcoc-alliance-hub-poc\.vercel\.app/.test(target)) {
  throw new Error(
    "End-to-end tests never run against Neon or production: see docs/development/testing.md.",
  );
}

const port = Number(process.env.E2E_PORT ?? 3100);
const baseURL = process.env.E2E_BASE_URL ?? `http://localhost:${port}`;
// Optional local override, e.g. a system Chrome when Playwright browsers are not installed.
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
const seenTours = tourIds.flatMap((id) =>
  (["member", "officer"] as const).map((role) => ({
    name: `mcoc-tour-seen:device:${tourFlag(id, role)}`,
    value: "1",
  })),
);
const chromiumLaunch = executablePath ? { launchOptions: { executablePath } } : {};

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL,
    trace: "on-first-retry",
    // This device has been asked to install already: the prompt would cover the page under test.
    // It has also seen every tour (the app open without sign-in keeps them under "device"): a tour
    // starts by itself and its overlay would cover what the tests click.
    storageState: {
      cookies: [],
      origins: [
        {
          origin: baseURL,
          localStorage: [{ name: "mcoc-install-asked", value: "1" }, ...seenTours],
        },
      ],
    },
  },
  // Mobile first: phones are the primary targets, desktop is checked too.
  projects: [
    { name: "mobile-chrome", use: { ...devices["Pixel 7"], ...chromiumLaunch } },
    { name: "mobile-safari", use: { ...devices["iPhone 15"] } },
    { name: "desktop-chrome", use: { ...devices["Desktop Chrome"], ...chromiumLaunch } },
  ],
  // Runs the production build; E2E_BASE_URL skips it to test a deployed environment.
  ...(process.env.E2E_BASE_URL
    ? {}
    : {
        webServer: {
          command: `pnpm build && pnpm start --port ${port}`,
          // The home page is static, so readiness does not depend on the database.
          url: baseURL,
          reuseExistingServer: !process.env.CI,
          // No sign-in provider here: open the app as the hub admin, as `pnpm dev` does.
          env: { LOCAL_OPEN_ACCESS: "true" },
          timeout: 180_000,
        },
      }),
});
