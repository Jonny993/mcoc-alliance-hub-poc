import { PageTitle } from "@mcoc/ui/page-title";
import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { ActivityLog, PresenceList } from "@/features/activity/activity-view";
import { getActivity, getFilterAlliances, getPeople } from "@/features/activity/queries";
import { getViewer } from "@/features/auth/access";

export const metadata: Metadata = { title: "Activity" };
export const dynamic = "force-dynamic";

/** Who does what, when and where, and who is online. Only the hub admin reads it. */
export default async function ActivityPage({ searchParams }: PageProps<"/activity">) {
  if (!(await getViewer()).hubAdmin) redirect("/dashboard");
  const raw = await searchParams;
  const one = (key: string) => {
    const value = raw[key];
    return typeof value === "string" && value !== "" ? value : undefined;
  };
  const kind = one("kind") === "visit" || one("kind") === "change" ? one("kind") : undefined;
  const allianceId = Number(one("alliance")) || undefined;
  const page = Math.max(0, Math.floor(Number(one("page")) || 0));
  const filter = {
    kind: kind as "visit" | "change" | undefined,
    userId: one("user"),
    section: one("section"),
    allianceId,
    page,
  };
  const params = {
    kind,
    user: one("user"),
    section: one("section"),
    alliance: allianceId ? String(allianceId) : undefined,
    people: one("people"),
  };
  const data = await Promise.all([getPeople(), getActivity(filter), getFilterAlliances()]).catch(
    (error: unknown) => {
      console.error("Activity unavailable", error);
      return null;
    },
  );
  if (!data) {
    return (
      <div className="page-container">
        <PageTitle>Activity</PageTitle>
        <p role="alert" className="rounded-card border-line bg-surface text-body border p-4">
          The activity is not available right now. Try again in a moment.
        </p>
      </div>
    );
  }
  const [people, log, alliances] = data;
  const now = new Date().getTime();
  return (
    <div className="page-container">
      <PageTitle>Activity</PageTitle>
      <div className="grid gap-6 min-[1200px]:grid-cols-[340px_1fr] min-[1200px]:items-start">
        <PresenceList people={people} params={params} showAll={params.people === "all"} now={now} />
        <ActivityLog
          rows={log.rows}
          more={log.more}
          filter={filter}
          params={params}
          alliances={alliances}
          people={people}
          personName={people.find((person) => person.userId === filter.userId)?.name}
        />
      </div>
    </div>
  );
}
