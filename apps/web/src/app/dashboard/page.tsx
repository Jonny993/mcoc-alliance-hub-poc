import { Badge } from "@mcoc/ui/badge";
import { Logo } from "@mcoc/ui/logo";
import { Button } from "@mcoc/ui/button";
import { UserPlus, Users } from "lucide-react";
import type { Metadata, Route } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { getMyAlliances, getViewer, type MyAlliance } from "@/features/auth/access";
import { EnterAllianceButton } from "@/features/alliance/enter-alliance-button";
import { getDeletedAlliances } from "@/features/alliance/queries";
import { UserMenu } from "@/features/auth/user-menu";
import { landingPath } from "@/features/guide/landing";
import { AddAlliance } from "@/features/dashboard/add-alliance";
import { DeletedAlliances } from "@/features/dashboard/deleted-alliances";
import { GameCard } from "@/features/dashboard/game-card";
import { BellButton } from "@/features/notifications/bell-button";
import { NoticeCountsProvider } from "@/features/notifications/notice-counts";
import { getNoticeCounts, getWaitingByAlliance } from "@/features/notifications/queries";
import { authEnabled } from "@/lib/auth";
import { appLogoVariant } from "@/lib/brand";

export const metadata: Metadata = { title: "My alliances" };
export const dynamic = "force-dynamic";

const roleLabels = { admin: "Admin", officer: "Officer", member: "Member" } as const;

/** The home of the app: the alliances the viewer can enter. */
export default async function DashboardPage() {
  const viewer = await getViewer();
  if (!viewer.signedIn) redirect("/login?next=/dashboard");
  let alliances: MyAlliance[] = [];
  let failed = false;
  try {
    alliances = await getMyAlliances();
  } catch (error) {
    console.error("Alliances unavailable", error);
    failed = true;
  }
  if (!failed && !viewer.hubAdmin) {
    if (alliances.length === 0) redirect("/welcome");
    // With one alliance there is nothing to choose: go straight in.
    const [only] = alliances;
    if (only && alliances.length === 1) redirect(await landingPath(only.slug));
  }

  const [waiting, counts, deleted] = await Promise.all([
    // Only where the viewer can link them to a player.
    getWaitingByAlliance(
      alliances.filter((alliance) => alliance.role !== "member").map((alliance) => alliance.id),
    ).catch(() => new Map<number, number>()),
    getNoticeCounts(),
    viewer.hubAdmin ? getDeletedAlliances().catch(() => []) : [],
  ]);

  // The in-game name, when it is the same in every alliance the person plays in.
  const names = new Set(alliances.flatMap((alliance) => alliance.playsAs ?? []));
  const playerName = names.size === 1 ? [...names][0] : undefined;
  const greeting = playerName ?? viewer.name;

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[100rem] flex-col gap-5 px-4 pt-[calc(env(safe-area-inset-top)+1.5rem)] pb-8 md:px-8">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Logo variant={appLogoVariant} size={36} />
          <span className="heading text-fg text-[13px] font-bold">MCOC Alliance HUB</span>
        </div>
        <div className="flex min-w-0 items-center gap-2">
          {authEnabled() && <UserMenu playerName={playerName} greeted />}
          {/* In the corner, as in every other page. */}
          <NoticeCountsProvider initial={counts}>
            <BellButton />
          </NoticeCountsProvider>
        </div>
      </div>
      <div className="border-line flex flex-wrap items-end justify-between gap-3 border-b pb-4">
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="heading text-fg text-[26px] font-bold">
            {greeting ? `Hi ${greeting}` : "My alliances"}
          </h1>
          <p className="text-body text-fg-muted">Choose the alliance to enter.</p>
        </div>
        {viewer.hubAdmin && <AddAlliance />}
      </div>
      {(viewer.hubAdmin || alliances.some((alliance) => alliance.role === "officer")) && (
        // As wide as the card of an alliance.
        <GameCard className="md:w-[calc(50%-0.5rem)]" />
      )}
      <section aria-label="Active alliances" className="flex flex-col gap-2">
        <h2 className="heading text-fg text-[17px] font-bold">Active alliances</h2>
        {failed ? (
          <p role="alert" className="rounded-card border-line bg-surface text-fg-muted border p-4">
            The alliances are not available right now. Try again in a moment.
          </p>
        ) : alliances.length === 0 ? (
          <p className="rounded-card border-line bg-surface text-fg-muted border p-4">
            There is no alliance yet. Add the first one.
          </p>
        ) : (
          <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {alliances.map((alliance) => (
              <li
                key={alliance.id}
                className="rounded-card border-line bg-surface flex flex-col gap-4 border p-5"
              >
                <div className="flex items-center gap-3">
                  {alliance.tag && (
                    <span className="border-line bg-surface-2 text-fg flex h-12 min-w-12 items-center justify-center rounded-md border px-2 text-[14px] font-bold">
                      {alliance.tag}
                    </span>
                  )}
                  <h2 className="heading text-fg min-w-0 flex-1 truncate text-[20px] font-bold">
                    {alliance.name}
                  </h2>
                </div>
                <dl className="flex gap-6">
                  {alliance.playsAs && (
                    <div>
                      <dt className="text-caption text-fg-muted">You play as</dt>
                      <dd className="text-body-strong text-fg">{alliance.playsAs}</dd>
                    </div>
                  )}
                  <div>
                    <dt className="text-caption text-fg-muted">Role</dt>
                    <dd>
                      <Badge tone="outline">{roleLabels[alliance.role]}</Badge>
                    </dd>
                  </div>
                </dl>
                {waiting.has(alliance.id) && (
                  <Button asChild className="border-accent-ink self-start">
                    <Link href={`/${alliance.slug}/members?tab=invites` as Route}>
                      <UserPlus aria-hidden /> {waiting.get(alliance.id)} waiting to join
                    </Link>
                  </Button>
                )}
                <div className="border-line flex items-center justify-between gap-3 border-t pt-4">
                  <span className="text-small text-fg-muted flex items-center gap-1.5">
                    <Users aria-hidden className="size-4" /> {alliance.memberCount} members
                  </span>
                  <EnterAllianceButton slug={alliance.slug} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
      <DeletedAlliances rows={deleted} />
    </main>
  );
}
