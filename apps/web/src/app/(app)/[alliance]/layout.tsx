import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import { getAccess } from "@/features/auth/access";

/** Only alliances the viewer may enter have an address. */
export default async function AllianceLayout({ children }: Readonly<{ children: ReactNode }>) {
  // A database outage is left to the pages, which say what is unavailable.
  const access = await getAccess().catch(() => undefined);
  if (access === null) redirect("/dashboard");
  return children;
}
