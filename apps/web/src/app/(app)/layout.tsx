import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";

import { ClassIconProvider } from "@mcoc/ui/class-icon";

import { getAllianceName } from "@/features/alliance/queries";
import { ALLIANCE_HEADER } from "@/features/alliance/slug";
import { getAccess, getMyAlliances, getViewer } from "@/features/auth/access";
import { mayPlan } from "@/features/auth/access-rules";
import { UserMenu } from "@/features/auth/user-menu";
import { AppShell } from "@/features/shell/app-shell";
import { RememberPage } from "@/features/shell/remember-page";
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
  if (access === null && !viewer.hubAdmin) redirect("/dashboard");
  const allianceName = await getAllianceName();
  const playerName = access
    ? (await getMyAlliances()).find((mine) => mine.id === access.allianceId)?.playsAs
    : undefined;
  // With the database down the address still says which alliance is open.
  const slug = access?.slug ?? (await headers()).get(ALLIANCE_HEADER) ?? undefined;
  return (
    <ClassIconProvider urls={classIconUrls()}>
      <AppShell
        allianceName={allianceName}
        allianceSlug={slug}
        showAdmin={viewer.hubAdmin}
        showPlanning={viewer.hubAdmin || mayPlan(access?.role)}
        canSwitch={viewer.hubAdmin || viewer.memberships.length > 1}
        account={authEnabled() ? <UserMenu playerName={playerName ?? undefined} /> : null}
      >
        <Suspense>
          <RememberPage />
        </Suspense>
        {children}
      </AppShell>
    </ClassIconProvider>
  );
}
