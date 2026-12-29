import { SectionTour } from "@/features/guide/section-tour";
import { Card } from "@mcoc/ui/card";
import { PageTitle } from "@mcoc/ui/page-title";
import { GuideHelp } from "@/features/guide/guide-help";
import type { Metadata, Route } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { AllianceHeader } from "@/features/alliance/alliance-settings";
import { isHubAdmin } from "@/features/alliance/permissions";
import { countAllMembers, getAlliance, type AllianceOverview } from "@/features/alliance/queries";

export const metadata: Metadata = { title: "Alliance settings" };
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
      <div className="page-container">
        <PageTitle>Alliance settings</PageTitle>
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

  const { alliance } = overview;
  if (!(await isHubAdmin())) redirect("/dashboard");
  return (
    <div className="page-container">
      <SectionTour tour="alliance-settings" role="officer" />
      <PageTitle help={<GuideHelp topic="alliance-settings" />}>Alliance settings</PageTitle>
      {/* A card from the tablet up, like the other settings; plain on a phone. */}
      <Card className="max-md:gap-4 max-md:border-0 max-md:bg-transparent max-md:p-0">
        <AllianceHeader
          allianceId={alliance.id}
          name={alliance.name}
          tag={alliance.tag}
          memberCount={await countAllMembers(alliance.id)}
          canEdit
        />
        <p className="text-small text-fg-muted">
          Players and invites are in{" "}
          <Link
            data-back
            data-tour="members-link"
            href={`/${alliance.slug}/members` as Route}
            className="text-accent-ink underline"
          >
            Members &amp; invites
          </Link>
          .
        </p>
      </Card>
    </div>
  );
}
