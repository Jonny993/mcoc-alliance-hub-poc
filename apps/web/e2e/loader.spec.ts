import { expect, test, type Page } from "@playwright/test";

import { allianceUrl } from "./alliance-url";

/** Slows the page data of every client-side navigation, so the loader has time to be seen. */
async function slowNavigations(page: Page) {
  await page.route(/_rsc=/, async (route) => {
    // Prefetches (the shell with its loading screen) are fast; the page's own data is slow.
    if (!route.request().headers()["next-router-prefetch"]) {
      await new Promise((resolve) => setTimeout(resolve, 1500));
    }
    await route.continue();
  });
}

interface Frame {
  x: number;
  y: number;
  w: number;
  loaders: number;
}

/** Records the logo of the loader on every animation frame until `stop` is called. */
async function recordLogo(page: Page) {
  await page.evaluate(() => {
    const frames: Frame[] = [];
    const w = window as unknown as { __frames: typeof frames; __run: boolean };
    w.__frames = frames;
    w.__run = true;
    const tick = () => {
      const logo = document.querySelector("[data-slot=loader] svg");
      if (logo) {
        const box = logo.getBoundingClientRect();
        frames.push({
          x: Math.round(box.x),
          y: Math.round(box.y),
          w: Math.round(box.width),
          loaders: document.querySelectorAll("[data-slot=loader]").length,
        });
      }
      if (w.__run) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  return async () => {
    await page.evaluate(() => {
      (window as unknown as { __run: boolean }).__run = false;
    });
    return page.evaluate(() => (window as unknown as { __frames: Frame[] }).__frames);
  };
}

test("one loader, always in the same place and size, from the click to the finished page", async ({
  page,
  isMobile,
}) => {
  await page.goto(await allianceUrl(page, "roster"));
  await page.waitForLoadState("networkidle");
  // The launch screen is a loader too, over the whole viewport: on a busy machine it is still
  // there when the network is quiet, and it is not one of the frames under test.
  await expect(page.locator("[data-slot=loader]")).toHaveCount(0);
  await slowNavigations(page);

  const nav = () => page.getByRole("navigation", { name: "Main" }).locator("visible=true");
  const targets = isMobile ? ["Defense", "War", "Roster"] : ["War plan", "Defense", "Roster"];
  const seen: Frame[] = [];

  for (const name of targets) {
    const stop = await recordLogo(page);
    await nav().getByRole("link", { name, exact: true }).click();
    const loader = page.locator("[data-slot=loader]");
    await expect(loader.first()).toBeVisible();
    await expect(loader).toHaveCount(0, { timeout: 15_000 });
    const frames = await stop();
    expect(frames.length).toBeGreaterThan(5);
    seen.push(...frames);
  }

  // The full-size logo, in the content area (not shrunk by the menu's icon rules).
  expect(Math.min(...seen.map((f) => f.w))).toBeGreaterThanOrEqual(100);
  // Same spot in every frame, including between routes.
  const [first] = seen;
  if (!first) throw new Error("no loader frame recorded");
  for (const frame of seen) expect({ ...frame, loaders: 1 }).toEqual({ ...first, loaders: 1 });
  // One loader at a time, never two on top of each other.
  expect(Math.max(...seen.map((f) => f.loaders))).toBe(1);
  // Horizontally in the middle of the content area, which is where the page itself starts.
  const main = await page.getByRole("main").boundingBox();
  if (!main) throw new Error("no main area");
  expect(Math.abs(first.x + first.w / 2 - (main.x + main.width / 2))).toBeLessThanOrEqual(2);
});
