import type { Metadata } from "next";

import { PageTitle } from "@mcoc/ui/page-title";

import { getAccess } from "@/features/auth/access";
import { mayPlan } from "@/features/auth/access-rules";
import { Guide } from "@/features/guide/guide";

export const metadata: Metadata = { title: "Guide" };
export const dynamic = "force-dynamic";

/** Only for people inside an alliance: the layout sends everybody else to the waiting page. */
export default async function GuidePage() {
  const access = await getAccess().catch(() => null);
  return (
    <div className="page-container">
      <PageTitle>Guide</PageTitle>
      <Guide initial={mayPlan(access?.role) ? "officer" : "member"} />
    </div>
  );
}
