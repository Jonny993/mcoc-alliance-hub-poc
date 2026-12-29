import { Compass } from "lucide-react";
import type { Metadata, Route } from "next";

import { PageTitle } from "@mcoc/ui/page-title";

import { getAccess, getViewer } from "@/features/auth/access";
import { mayPlan } from "@/features/auth/access-rules";
import { battleDeckSteps, guideFor, quickFillSteps } from "@/features/guide/content";
import { Guide } from "@/features/guide/guide";
import { isTourId, tourHref, type TourId } from "@/features/guide/tours";
import { ButtonLink } from "@/features/shared/button-link";
import { tutorialImageUrls } from "@/lib/assets";

export const metadata: Metadata = { title: "Guide" };
export const dynamic = "force-dynamic";

/** Only for people inside an alliance: the layout sends everybody else to the waiting page. */
export default async function GuidePage({ searchParams }: PageProps<"/guide">) {
  const access = await getAccess().catch(() => null);
  const { hubAdmin } = await getViewer();
  const { topic: asked } = await searchParams;
  const topic = typeof asked === "string" ? asked : undefined;
  const role = hubAdmin ? "admin" : mayPlan(access?.role) ? "officer" : "member";
  // One link per topic that has a tour; made here, because each carries its own number.
  const tourLinks = Object.fromEntries(
    access
      ? guideFor(role)
          .filter((item) => isTourId(item.id))
          .map((item) => [item.id, tourHref(access.slug, item.id as TourId)])
      : [],
  );
  return (
    <div className="page-container">
      <PageTitle
        actions={
          access && (
            <ButtonLink size="sm" href={tourHref(access.slug) as Route}>
              <Compass aria-hidden /> Take the tour
            </ButtonLink>
          )
        }
      >
        Guide
      </PageTitle>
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
