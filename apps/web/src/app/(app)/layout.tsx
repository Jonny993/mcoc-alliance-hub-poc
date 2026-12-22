import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import { ClassIconProvider } from "@mcoc/ui/class-icon";

import { getAllianceName } from "@/features/alliance/queries";
import { getAccess, getViewer } from "@/features/auth/access";
import { UserMenu } from "@/features/auth/user-menu";
import { AppShell } from "@/features/shell/app-shell";
import { classIconUrls } from "@/lib/assets";
import { authEnabled } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** Everything inside the app needs a signed-in member who has entered an alliance. */
export default async function AppLayout({ children }: Readonly<{ children: ReactNode }>) {
  const viewer = await getViewer();
  if (!viewer.signedIn) redirect("/login");
  if (!viewer.hubAdmin && viewer.memberships.length === 0) redirect("/welcome");
  // A database outage must not lock the app out: the pages say what is unavailable.
  const access = await getAccess().catch(() => undefined);
  // The catalog needs no alliance; a hub admin without one still reaches the hub from here.
  if (access === null && !viewer.hubAdmin) redirect("/hub");
  const allianceName = await getAllianceName();
  return (
    <ClassIconProvider urls={classIconUrls()}>
      <AppShell
        allianceName={allianceName}
        showAdmin={viewer.hubAdmin}
        account={authEnabled() ? <UserMenu /> : null}
      >
        {children}
      </AppShell>
    </ClassIconProvider>
  );
}
