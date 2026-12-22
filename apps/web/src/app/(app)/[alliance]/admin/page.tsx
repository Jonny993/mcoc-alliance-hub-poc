import { BATTLEGROUPS, MAX_ALLIANCE_MEMBERS, MEMBERS_PER_BATTLEGROUP } from "@mcoc/db/schema";
import { Badge } from "@mcoc/ui/badge";
import { PageTitle } from "@mcoc/ui/page-title";
import { ChevronRight } from "lucide-react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AdminTabs } from "@/features/defense/admin-tabs";
import { AccountsPanel, InvitesPanel } from "@/features/alliance/access-panel";
import { ImportExport } from "@/features/alliance/import-export";
import { AllianceHeader } from "@/features/alliance/alliance-settings";
import { AddMemberDialog, MemberRow } from "@/features/alliance/forms";
import { canManageAlliance } from "@/features/alliance/permissions";
import { RefreshButton } from "@/features/shared/refresh-button";
import {
  getAccessOverview,
  getAlliance,
  type AccessOverview,
  type AllianceOverview,
} from "@/features/alliance/queries";
import { countByBattlegroup } from "@/features/alliance/schema";

export const metadata: Metadata = { title: "Admin" };
export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const canEdit = await canManageAlliance();
  if (!canEdit) redirect("/dashboard");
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
  let accessOverview: AccessOverview = { invites: [], accounts: [] };
  try {
    accessOverview = await getAccessOverview(alliance.id);
  } catch (error) {
    console.error("Invites unavailable", error);
  }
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
      <AdminTabs current="alliance" />
      <AllianceHeader
        allianceId={alliance.id}
        name={alliance.name}
        tag={alliance.tag}
        memberCount={members.length}
        canEdit={canEdit}
      />

      <details className="group rounded-card border-line bg-surface overflow-hidden border">
        <summary className="hover:bg-surface-2 min-h-touch-target flex cursor-pointer list-none items-center gap-2 px-4 py-3 [&::-webkit-details-marker]:hidden">
          <ChevronRight
            aria-hidden
            className="text-fg-muted size-4 transition-transform group-open:rotate-90"
          />
          <h3 className="heading text-fg text-[17px] font-bold">Import and export</h3>
        </summary>
        <div className="border-line border-t p-4">
          <ImportExport
            allianceId={alliance.id}
            canEdit={canEdit}
            hasMembers={members.length > 0}
            full={members.length >= MAX_ALLIANCE_MEMBERS}
          />
        </div>
      </details>

      <details className="group rounded-card border-line bg-surface overflow-hidden border">
        <summary className="hover:bg-surface-2 min-h-touch-target flex cursor-pointer list-none items-center gap-2 px-4 py-3 [&::-webkit-details-marker]:hidden">
          <ChevronRight
            aria-hidden
            className="text-fg-muted size-4 transition-transform group-open:rotate-90"
          />
          <h3 className="heading text-fg text-[17px] font-bold">Invite links</h3>
        </summary>
        <div className="border-line border-t py-3">
          <InvitesPanel invites={accessOverview.invites} canEdit={canEdit} />
        </div>
      </details>

      <details className="group rounded-card border-line bg-surface overflow-hidden border">
        <summary className="hover:bg-surface-2 min-h-touch-target flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 [&::-webkit-details-marker]:hidden">
          <h3 className="heading text-fg flex items-center gap-2 text-[17px] font-bold">
            <ChevronRight
              aria-hidden
              className="text-fg-muted size-4 transition-transform group-open:rotate-90"
            />
            Accounts
          </h3>
          <span className="flex items-center gap-2">
            <Badge>{accessOverview.accounts.length} joined</Badge>
            <RefreshButton label="Refresh accounts" />
          </span>
        </summary>
        <div className="border-line border-t">
          <AccountsPanel
            accounts={accessOverview.accounts}
            members={members}
            allianceId={alliance.id}
            canEdit={canEdit}
          />
        </div>
      </details>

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
              <span className="flex items-center gap-2">
                <Badge tone={full ? "accent" : "neutral"}>
                  {counts[bg]} / {MEMBERS_PER_BATTLEGROUP}
                </Badge>
                <AddMemberDialog
                  allianceId={alliance.id}
                  battlegroup={bg}
                  canAdd={canEdit && !full}
                  reason={`Battlegroup ${bg} is full (${MEMBERS_PER_BATTLEGROUP} members)`}
                />
              </span>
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
    </div>
  );
}
