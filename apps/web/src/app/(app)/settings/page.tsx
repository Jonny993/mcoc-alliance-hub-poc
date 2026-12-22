import type { Metadata } from "next";
import { headers } from "next/headers";

import { PageTitle } from "@mcoc/ui/page-title";

import { SignInMethods } from "@/features/auth/sign-in-methods";
import { ThemePicker } from "@/features/settings/theme-picker";
import { auth, authEnabled, enabledProviders } from "@/lib/auth";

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
  const { error } = await searchParams;
  const accounts = await signInAccounts();
  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <PageTitle>Settings</PageTitle>
      {accounts && (
        <SignInMethods
          providers={enabledProviders()}
          accounts={accounts}
          error={typeof error === "string" ? error : undefined}
        />
      )}
      <ThemePicker />
      <p className="text-small text-fg-muted">The theme is saved on this device.</p>
    </div>
  );
}
