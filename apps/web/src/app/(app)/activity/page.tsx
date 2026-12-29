import { PageTitle } from "@mcoc/ui/page-title";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { ActivityLog, PresenceList } from "@/features/activity/activity-view";
import { parsePageSize } from "@/features/activity/sizes";
import { RefreshButton } from "@/features/activity/refresh-button";
import { getActivity, getFilterAlliances, getPeople } from "@/features/activity/queries";
import { ALLIANCE_COOKIE } from "@/features/alliance/slug";
import { getAccess, getViewer } from "@/features/auth/access";
import { GuideHelp } from "@/features/guide/guide-help";
import { SectionTour } from "@/features/guide/section-tour";

export const metadata: Metadata = { title: "Activities" };
export const dynamic = "force-dynamic";

/** Who does what, when and where, and who is online. Only the hub admin reads it. */
export default async function ActivityPage({ searchParams }: PageProps<"/activity">) {
  if (!(await getViewer()).hubAdmin) redirect("/dashboard");
  const raw = await searchParams;
  const one = (key: string) => {
    const value = raw[key];
    return typeof value === "string" && value !== "" ? value : undefined;
  };
  const page = Math.max(0, Math.floor(Number(one("page")) || 0));
  const alliances = await getFilterAlliances().catch((error: unknown) => {
    console.error("Activity unavailable", error);
    return null;
  });
  // It opens on the alliance the admin is in; "all" shows every alliance.
  const remembered = (await cookies()).get(ALLIANCE_COOKIE)?.value;
  const current = await getAccess().catch(() => null);
  // The alliance of the header; without one (no page of an alliance opened yet), the first.
  const from = one("from");
  const defaultAlliance =
    alliances?.find((entry) => entry.slug === from)?.id ??
    current?.allianceId ??
    alliances?.find((entry) => entry.slug === remembered)?.id ??
    alliances?.[0]?.id;
  const chosen = one("alliance");
  const allianceId = chosen === "all" ? undefined : Number(chosen) || defaultAlliance;
  const filter = {
    kind: (one("kind") === "visit" || one("kind") === "change" ? one("kind") : undefined) as
      "visit" | "change" | undefined,
    userId: one("user"),
    section: one("section"),
    allianceId,
    page,
    pageSize: parsePageSize(one("size")),
  };
  const params = {
    kind: filter.kind,
    user: filter.userId,
    section: filter.section,
    alliance: chosen,
    people: one("people"),
    from,
  };
  const values = {
    user: filter.userId ?? "",
    section: filter.section ?? "",
    alliance: allianceId ? String(allianceId) : "all",
  };
  const filtersActive =
    Boolean(filter.kind || filter.userId || filter.section) ||
    (allianceId ?? null) !== (defaultAlliance ?? null);
  const data = alliances
    ? await Promise.all([getPeople(), getActivity(filter)]).catch((error: unknown) => {
        console.error("Activity unavailable", error);
        return null;
      })
    : null;
  if (!data) {
    return (
      <div className="page-container">
        <PageTitle actions={<RefreshButton />}>Activities</PageTitle>
        <p role="alert" className="rounded-card border-line bg-surface text-body border p-4">
          The activity is not available right now. Try again in a moment.
        </p>
      </div>
    );
  }
  const [people, log] = data;
  const now = new Date().getTime();
  return (
    <div className="page-container">
      <SectionTour tour="activity" role="officer" />
      <PageTitle help={<GuideHelp topic="activity" />} actions={<RefreshButton />}>
        Activities
      </PageTitle>
      <div className="grid gap-6 min-[1200px]:grid-cols-[300px_1fr] min-[1200px]:items-start">
        <PresenceList people={people} params={params} showAll={params.people === "all"} now={now} />
        <ActivityLog
          rows={log.rows}
          pages={log.pages}
          total={log.total}
          filter={filter}
          params={params}
          alliances={alliances ?? []}
          people={people}
          values={values}
          filtersActive={filtersActive}
          resetTo={from}
        />
      </div>
    </div>
  );
}
