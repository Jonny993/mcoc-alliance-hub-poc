import { BATTLEGROUPS, MAX_ALLIANCE_MEMBERS, MEMBERS_PER_BATTLEGROUP } from "@mcoc/db/schema";
import { Badge } from "@mcoc/ui/badge";
import { PageTitle } from "@mcoc/ui/page-title";
import { ChevronRight } from "lucide-react";
import type { Metadata } from "next";

import { ImportExport } from "@/features/alliance/import-export";
import { AllianceHeader } from "@/features/alliance/alliance-settings";
import { AddMemberForm, CreateAllianceForm, MemberRow } from "@/features/alliance/forms";
import { canManageAlliance } from "@/features/alliance/permissions";
import { getAlliance, type AllianceOverview } from "@/features/alliance/queries";
import { countByBattlegroup } from "@/features/alliance/schema";

export const metadata: Metadata = { title: "Admin" };
export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const canEdit = canManageAlliance();
  let overview: AllianceOverview | null = null;
  let failed = false;
  try {
    overview = await getAlliance();
  } catch (error) {
    failed = true;
    console.error("Alliance unavailable", error);
  }

  const readOnlyNote = !canEdit && (
    <p className="rounded-card border-line bg-surface text-small text-fg-muted border p-3">
      The alliance is read-only here until accounts arrive. Run the app locally to edit it.
    </p>
  );

  if (failed) {
    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
        <PageTitle>Admin</PageTitle>
        <p
          role="alert"
          className="rounded-card border-line bg-surface text-body text-fg border p-4"
        >
          The alliance is not available right now. Try again in a moment.
        </p>
      </div>
    );
  }

  if (!overview) {
    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
        <PageTitle>Admin</PageTitle>
        {readOnlyNote}
        <section className="rounded-card border-line bg-surface flex flex-col gap-3 border p-4">
          <h2 className="heading text-fg text-[17px] font-bold">Create the alliance</h2>
          <p className="text-body text-fg-muted">
            Name the alliance first. Then add its {MAX_ALLIANCE_MEMBERS} players in{" "}
            {BATTLEGROUPS.length} battlegroups of {MEMBERS_PER_BATTLEGROUP}.
          </p>
          <CreateAllianceForm canEdit={canEdit} />
        </section>
      </div>
    );
  }

  const { alliance, members } = overview;
  const counts = countByBattlegroup(members);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      <div className="flex items-end justify-between gap-3">
        <PageTitle>Admin</PageTitle>
        <p className="text-small text-fg-muted">
          <span className="text-body-strong text-fg">{members.length}</span> /{" "}
          {MAX_ALLIANCE_MEMBERS} members
        </p>
      </div>
      {readOnlyNote}
      <AllianceHeader
        allianceId={alliance.id}
        name={alliance.name}
        memberCount={members.length}
        canEdit={canEdit}
      />

      <section className="rounded-card border-line bg-surface flex flex-col gap-3 border p-4">
        <h2 className="heading text-fg text-[17px] font-bold">Import and export</h2>
        <ImportExport
          allianceId={alliance.id}
          canEdit={canEdit}
          hasMembers={members.length > 0}
          full={members.length >= MAX_ALLIANCE_MEMBERS}
        />
      </section>

      {BATTLEGROUPS.map((bg) => {
        const inGroup = members.filter((member) => member.battlegroup === bg);
        const full = counts[bg] >= MEMBERS_PER_BATTLEGROUP;
        return (
          <details
            key={bg}
            className="group rounded-card border-line bg-surface overflow-hidden border"
          >
            <summary className="hover:bg-surface-2 min-h-touch-target flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
              <h3 className="heading text-fg flex items-center gap-2 text-[17px] font-bold">
                <ChevronRight
                  aria-hidden
                  className="text-fg-muted size-4 transition-transform group-open:rotate-90"
                />
                Battlegroup {bg}
              </h3>
              <Badge tone={full ? "accent" : "neutral"}>
                {counts[bg]} / {MEMBERS_PER_BATTLEGROUP}
              </Badge>
            </summary>
            {inGroup.length === 0 ? (
              <p className="border-line text-small text-fg-muted border-t px-4 py-3">
                No members yet.
              </p>
            ) : (
              <ul>
                {inGroup.map((member) => (
                  <MemberRow key={member.id} member={member} members={members} canEdit={canEdit} />
                ))}
              </ul>
            )}
          </details>
        );
      })}

      <section className="rounded-card border-line bg-surface flex flex-col gap-3 border p-4">
        <h2 className="heading text-fg text-[17px] font-bold">Add a member</h2>
        <AddMemberForm
          allianceId={alliance.id}
          battlegroup={BATTLEGROUPS.find((bg) => counts[bg] < MEMBERS_PER_BATTLEGROUP) ?? 1}
          canEdit={canEdit && members.length < MAX_ALLIANCE_MEMBERS}
        />
        {members.length >= MAX_ALLIANCE_MEMBERS && (
          <p className="text-small text-fg-muted">
            The alliance is full ({MAX_ALLIANCE_MEMBERS} members): remove one to add another.
          </p>
        )}
      </section>
    </div>
  );
}
