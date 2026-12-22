import type { Route } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { LAST_PAGE_COOKIE, lastPage } from "@/features/alliance/last-page";

/**
 * Where the app opens (also the installed one, and after signing in): the last alliance page seen
 * on this device, else the dashboard. Access to that page is checked there as on any visit.
 */
export default async function HomePage() {
  const page = lastPage((await cookies()).get(LAST_PAGE_COOKIE)?.value);
  redirect((page ?? "/dashboard") as Route);
}
