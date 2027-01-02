import type { Route } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { LAST_PAGE_COOKIE, lastPage } from "@/features/alliance/last-page";
import { mayReopen } from "@/features/alliance/last-page-access";
import { getMyAlliances } from "@/features/auth/access";

/**
 * Where the app opens (also the installed one, and after signing in): the last alliance page seen
 * on this device if they may still open it, else the dashboard. Access to that page is checked there as on any visit.
 */
export default async function HomePage() {
  const saved = lastPage((await cookies()).get(LAST_PAGE_COOKIE)?.value);
  // A page they may no longer see (left the alliance, no longer an officer) is not reopened.
  const page =
    saved && mayReopen(saved, await getMyAlliances().catch(() => [])) ? saved : undefined;
  redirect((page ?? "/dashboard") as Route);
}
