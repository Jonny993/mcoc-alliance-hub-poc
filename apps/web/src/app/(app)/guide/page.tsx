import type { Metadata } from "next";

import { PageTitle } from "@mcoc/ui/page-title";

import { getMenuAccess, getViewer } from "@/features/auth/access";
import { mayPlan } from "@/features/auth/access-rules";
import { battleDeckSteps, guideFor, quickFillSteps } from "@/features/guide/content";
import { Guide } from "@/features/guide/guide";
import { tourForTopic } from "@/features/guide/topics";
import { tourHref } from "@/features/guide/tours";
import { tutorialImageUrls } from "@/lib/assets";

export const metadata: Metadata = { title: "Guide" };
export const dynamic = "force-dynamic";

/** Only for people inside an alliance: the layout sends everybody else to the waiting page. */
export default async function GuidePage({ searchParams }: PageProps<"/guide">) {
  // The alliance the menus lead to: this page has none in its address.
  const access = await getMenuAccess().catch(() => null);
  const { hubAdmin } = await getViewer();
  const { topic: asked } = await searchParams;
  const topic = typeof asked === "string" ? asked : undefined;
  const role = hubAdmin ? "admin" : mayPlan(access?.role) ? "officer" : "member";
  // One link per topic that has a tour; made here, because each carries its own number.
  const tourLinks = Object.fromEntries(
    access
      ? guideFor(role).flatMap((item) => {
          // Notifications: the panel with the steps to turn them on, here and now.
          if (item.id === "notifications") return [[item.id, "/settings?push-guide=1"]];
          const tour = tourForTopic(item.id);
          return tour ? [[item.id, tourHref(access.slug, tour)]] : [];
        })
      : [],
  );
  return (
    <div className="page-container">
      <PageTitle>Guide</PageTitle>
      <Guide
        role={role}
        topic={topic}
        tourLinks={tourLinks}
        imageUrls={tutorialImageUrls(
          [...battleDeckSteps, ...quickFillSteps].flatMap((step) => step.image ?? []),
        )}
      />
    </div>
  );
}
