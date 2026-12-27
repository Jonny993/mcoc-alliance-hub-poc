import { allianceAccounts, allianceMembers, alliances } from "@mcoc/db/schema";
import { Logo } from "@mcoc/ui/logo";
import { and, eq, isNull, sql } from "drizzle-orm";
import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { hasDisabledPlayer } from "@/features/alliance/disabled-player";
import { getViewer } from "@/features/auth/access";
import { DeleteProfile } from "@/features/auth/delete-profile";
import { UserMenu } from "@/features/auth/user-menu";
import { getPushConfig } from "@/features/notifications/config";
import { TellMeWhenIn } from "@/features/notifications/push-device";
import { RefreshButton } from "@/features/shared/refresh-button";
import { authEnabled } from "@/lib/auth";
import { appLogoVariant } from "@/lib/brand";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Invite needed" };
export const dynamic = "force-dynamic";

/** The courtesy page for a signed-in account that is not in any alliance. It shows no data. */
export default async function WelcomePage() {
  const viewer = await getViewer();
  if (!viewer.signedIn) redirect("/login");
  if (viewer.hubAdmin || viewer.memberships.length > 0) redirect("/dashboard");
  // Accounts that accepted an invite wait here until an officer gives them a player.
  const waiting = viewer.userId
    ? await db()
        .select({ name: alliances.name, tag: alliances.tag })
        .from(allianceAccounts)
        .innerJoin(alliances, eq(alliances.id, allianceAccounts.allianceId))
        .where(
          and(
            eq(allianceAccounts.userId, viewer.userId),
            isNull(alliances.archivedAt),
            // Where they were removed, no request is pending.
            sql`not exists (select 1 from ${allianceMembers} m
              where m.alliance_id = ${allianceAccounts.allianceId}
                and m.user_id = ${allianceAccounts.userId} and m.disabled_at is not null)`,
          ),
        )
    : [];
  // A profile with a removed player is not a spare double: deleting it would lose the link.
  const keepsData = viewer.userId ? await hasDisabledPlayer(viewer.userId) : false;
  const push = waiting.length > 0 ? await getPushConfig().catch(() => null) : null;
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col items-center justify-center gap-4 p-6 text-center">
      <Logo variant={appLogoVariant} size={56} />
      <h1 className="heading text-fg text-[24px] font-bold break-words">
        {waiting.length > 0 ? "Request sent" : "You are not in an alliance yet"}
      </h1>
      <p className="text-body text-fg-muted">
        {waiting.length > 0 ? (
          <>
            You asked to join{" "}
            <strong className="text-fg">
              {waiting.map(({ tag, name }) => `[${tag}] ${name}`).join(", ")}
            </strong>
            . An officer will add you soon.
          </>
        ) : (
          "Check that you received an invite link and opened it."
        )}
      </p>
      <RefreshButton label="Check again">Press here to refresh</RefreshButton>
      {push?.publicKey && <TellMeWhenIn config={push} />}
      {authEnabled() && <UserMenu />}
      {authEnabled() && !keepsData && <DeleteProfile />}
    </main>
  );
}
