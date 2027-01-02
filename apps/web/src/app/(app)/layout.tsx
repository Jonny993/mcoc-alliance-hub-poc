import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";

import { ClassIconProvider } from "@mcoc/ui/class-icon";

import { VisitTracker } from "@/features/activity/visit-tracker";
import { KeepTimeZone } from "@/features/attack-check/keep-time-zone";
import { getAllianceName } from "@/features/alliance/queries";
import { allianceTitle } from "@/features/alliance/title";
import { ALLIANCE_HEADER } from "@/features/alliance/slug";
import { getAccess, getMenuAccess, getMyAlliances, getViewer } from "@/features/auth/access";
import { mayPlan } from "@/features/auth/access-rules";
import { AccountSummary } from "@/features/auth/account-summary";
import { InstallPrompt } from "@/features/install/install-prompt";
import { getPushConfig } from "@/features/notifications/config";
import { KeepPush } from "@/features/notifications/keep-push";
import { NoticeCountsProvider } from "@/features/notifications/notice-counts";
import { getNoticeCounts } from "@/features/notifications/queries";
import { AppShell } from "@/features/shell/app-shell";
import { RememberPage } from "@/features/shell/remember-page";
import { getWhatsNew } from "@/features/whats-new/queries";
import { WhatsNewPrompt } from "@/features/whats-new/whats-new-prompt";
import { classIconUrls } from "@/lib/assets";

export const dynamic = "force-dynamic";

/** Everything inside the app needs a signed-in member who has entered an alliance. */
export default async function AppLayout({ children }: Readonly<{ children: ReactNode }>) {
  const viewer = await getViewer();
  if (!viewer.signedIn) redirect("/login");
  if (!viewer.hubAdmin && viewer.memberships.length === 0) redirect("/welcome");
  // A database outage must not lock the app out: the pages say what is unavailable.
  const access = await getAccess().catch(() => undefined);
  const inAddress = (await headers()).get(ALLIANCE_HEADER);
  // The notifications, the settings and the catalog need no alliance: only its own pages do.
  if (access === null && inAddress && !viewer.hubAdmin) redirect("/dashboard");
  const menu = await getMenuAccess().catch(() => undefined);
  const whatsNew = await getWhatsNew().catch(() => null);
  const [mine, allianceName, counts, push] = await Promise.all([
    getMyAlliances().catch(() => []),
    getAllianceName(),
    getNoticeCounts(),
    getPushConfig().catch(() => null),
  ]);
  // With the database down the address still says which alliance is open.
  const slug = menu?.slug ?? inAddress ?? undefined;
  return (
    <ClassIconProvider urls={classIconUrls()}>
      <NoticeCountsProvider initial={counts}>
        <AppShell
          allianceName={allianceName}
          allianceSlug={slug}
          alliances={mine.map(({ slug, tag, name, role }) => ({
            slug,
            role,
            name: allianceTitle(tag, name),
          }))}
          showAdmin={viewer.hubAdmin}
          showPlanning={viewer.hubAdmin || mayPlan(menu?.role)}
          canSwitch={viewer.hubAdmin || viewer.memberships.length > 1}
          sidebarAccount={<AccountSummary menu />}
        >
          <Suspense>
            <RememberPage />
          </Suspense>
          <VisitTracker />
          {children}
          {/* Only for people who are in: past the invite and the waiting page. */}
          {(access || viewer.memberships.length > 0) && <InstallPrompt />}
          {whatsNew && (
            <WhatsNewPrompt
              id={whatsNew.id}
              intro={whatsNew.intro}
              items={whatsNew.items}
              due={whatsNew.due}
            />
          )}
          {viewer.userId && <KeepTimeZone userId={viewer.userId} />}
          {push?.publicKey && <KeepPush {...push} />}
        </AppShell>
      </NoticeCountsProvider>
    </ClassIconProvider>
  );
}
