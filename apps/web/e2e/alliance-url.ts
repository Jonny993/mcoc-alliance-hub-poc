import { test, type Page } from "@playwright/test";

/**
 * The address of a section of an alliance. The slug depends on the database behind the run: the
 * first alliance of the dashboard, or a made-up one when there is no database (the pages then say
 * what is unavailable). With a database and no alliance there is nothing to visit: skip.
 */
export async function allianceUrl(page: Page, section: string): Promise<string> {
  await page.goto("/dashboard");
  const enter = page.getByRole("link", { name: "Enter alliance" }).first();
  const unavailable = page.getByText("The alliances are not available");
  await enter.or(unavailable).or(page.getByText("There is no alliance yet")).waitFor();
  if (await unavailable.isVisible()) return `/e2e/${section}`;
  test.skip(!(await enter.isVisible()), "needs an alliance in the database");
  const slug = (await enter.getAttribute("href"))?.split("/")[1];
  return `/${slug}/${section}`;
}
