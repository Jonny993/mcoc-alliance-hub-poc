import { Compass } from "lucide-react";
import type { Metadata, Route } from "next";

import { PageTitle } from "@mcoc/ui/page-title";

import { getAccess } from "@/features/auth/access";
import { mayPlan } from "@/features/auth/access-rules";
import { battleDeckSteps, quickFillSteps } from "@/features/guide/content";
import { Guide } from "@/features/guide/guide";
import { audienceFor } from "@/features/guide/topics";
import { tourHref } from "@/features/guide/tours";
import { ButtonLink } from "@/features/shared/button-link";
import { tutorialImageUrls } from "@/lib/assets";

export const metadata: Metadata = { title: "Guide" };
export const dynamic = "force-dynamic";

/** Only for people inside an alliance: the layout sends everybody else to the waiting page. */
export default async function GuidePage({ searchParams }: PageProps<"/guide">) {
  const access = await getAccess().catch(() => null);
  const { topic: asked } = await searchParams;
  const topic = typeof asked === "string" ? asked : undefined;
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
        initial={audienceFor(topic, mayPlan(access?.role) ? "officer" : "member")}
        topic={topic}
        imageUrls={tutorialImageUrls(
          [...battleDeckSteps, ...quickFillSteps].flatMap((step) => step.image ?? []),
        )}
      />
    </div>
  );
}
