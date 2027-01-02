import type { Metadata } from "next";
import { SectionTour } from "@/features/guide/section-tour";
import { tourRole } from "@/features/guide/tour-role";
import { headers } from "next/headers";

import { PageTitle } from "@mcoc/ui/page-title";
import { GuideHelp } from "@/features/guide/guide-help";

import { AccountSummary } from "@/features/auth/account-summary";
import { SignInMethods } from "@/features/auth/sign-in-methods";
import { InstallCard } from "@/features/install/install-card";
import { NotificationSettings } from "@/features/notifications/notification-settings";
import { Credits } from "@/features/settings/credits";
import { formatBuildInfo } from "@/features/settings/build-info";
import { ThemePicker } from "@/features/settings/theme-picker";
import { getWhatsNew } from "@/features/whats-new/queries";
import { VersionRow } from "@/features/whats-new/version-row";
import { auth, authEnabled, enabledProviders } from "@/lib/auth";
import { serverEnv } from "@/lib/env";

export const metadata: Metadata = { title: "Settings" };
export const dynamic = "force-dynamic";

/** The sign-in methods of the profile, or null without sign-in or with the database down. */
async function signInAccounts() {
  if (!authEnabled()) return null;
  try {
    const accounts = await auth().api.listUserAccounts({ headers: await headers() });
    return accounts.map(({ id, providerId }) => ({ id, providerId }));
  } catch (error) {
    console.error("Sign-in methods unavailable", error);
    return null;
  }
}

export default async function SettingsPage({ searchParams }: PageProps<"/settings">) {
  const { error, "push-guide": pushGuide } = await searchParams;
  const accounts = await signInAccounts();
  const env = serverEnv();
  const build = formatBuildInfo({
    ref: env.VERCEL_GIT_COMMIT_REF,
    commit: env.VERCEL_GIT_COMMIT_SHA,
    // Written into the bundle by next.config.ts.
    builtAt: process.env.BUILD_TIME,
  });
  const whatsNew = await getWhatsNew().catch(() => null);
  return (
    <div className="page-container">
      <SectionTour tour="settings" role={await tourRole()} quiet={pushGuide === "1"} />
      <PageTitle help={<GuideHelp topic="settings" />}>Settings</PageTitle>
      {/* Phone and tablet: sign-out lives here; the desktop sidebar has it. */}
      <AccountSummary className="lg:hidden" />
      {accounts && (
        <SignInMethods
          providers={enabledProviders()}
          accounts={accounts}
          error={typeof error === "string" ? error : undefined}
        />
      )}
      <NotificationSettings guide={pushGuide === "1"} />
      <InstallCard />
      <ThemePicker />
      <p className="text-small text-fg-muted">The theme is saved on this device.</p>
      {whatsNew ? (
        <VersionRow id={whatsNew.id} intro={whatsNew.intro} items={whatsNew.items} build={build} />
      ) : (
        <p className="text-small text-fg-muted">Build: {build}</p>
      )}
      <Credits />
    </div>
  );
}
