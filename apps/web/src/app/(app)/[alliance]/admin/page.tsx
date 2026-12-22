import { PageTitle } from "@mcoc/ui/page-title";
import type { Metadata, Route } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { AllianceHeader } from "@/features/alliance/alliance-settings";
import { isHubAdmin } from "@/features/alliance/permissions";
import { getAlliance, type AllianceOverview } from "@/features/alliance/queries";
import { AdminTabs } from "@/features/defense/admin-tabs";

export const metadata: Metadata = { title: "Admin" };
export const dynamic = "force-dynamic";

export default async function AdminPage() {
  let overview: AllianceOverview | null = null;
  let failed = false;
  try {
    overview = await getAlliance();
  } catch (error) {
    failed = true;
    console.error("Alliance unavailable", error);
  }

  if (failed) {
    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
        <PageTitle>Admin</PageTitle>
        <AdminTabs current="alliance" />
        <p
          role="alert"
          className="rounded-card border-line bg-surface text-body text-fg border p-4"
        >
          The alliance is not available right now. Try again in a moment.
        </p>
      </div>
    );
  }

  // No alliance entered: they are chosen and created in the hub.
  if (!overview) redirect("/dashboard");

  const { alliance, members } = overview;
  if (!(await isHubAdmin())) redirect("/dashboard");
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      <PageTitle>Admin</PageTitle>
      <AdminTabs current="alliance" />
      <AllianceHeader
        allianceId={alliance.id}
        name={alliance.name}
        tag={alliance.tag}
        memberCount={members.length}
        canEdit
      />

      <p className="text-small text-fg-muted">
        Players and invites are in{" "}
        <Link href={`/${alliance.slug}/members` as Route} className="text-accent-ink underline">
          Members &amp; invites
        </Link>
        .
      </p>
    </div>
  );
}
