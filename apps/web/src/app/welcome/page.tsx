import { Logo } from "@mcoc/ui/logo";
import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { getViewer } from "@/features/auth/access";
import { DeleteProfile } from "@/features/auth/delete-profile";
import { UserMenu } from "@/features/auth/user-menu";
import { RefreshButton } from "@/features/shared/refresh-button";
import { authEnabled } from "@/lib/auth";
import { appLogoVariant } from "@/lib/brand";

export const metadata: Metadata = { title: "Invite needed" };
export const dynamic = "force-dynamic";

/** The courtesy page for a signed-in account that is not in any alliance. It shows no data. */
export default async function WelcomePage() {
  const viewer = await getViewer();
  if (!viewer.signedIn) redirect("/login");
  if (viewer.hubAdmin || viewer.memberships.length > 0) redirect("/dashboard");
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col items-center justify-center gap-4 p-6 text-center">
      <Logo variant={appLogoVariant} size={56} />
      <h1 className="heading text-fg text-[24px] font-bold">You are not in an alliance yet</h1>
      <p className="text-body text-fg-muted">
        Check that you received an invite link and opened it. If you already accepted one, ask the
        admin to link your account to your player.
      </p>
      <RefreshButton label="Check again">Press here to refresh</RefreshButton>
      {authEnabled() && <UserMenu />}
      {authEnabled() && <DeleteProfile />}
    </main>
  );
}
