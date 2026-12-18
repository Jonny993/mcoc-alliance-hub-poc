import { BATTLEGROUPS, MAX_ALLIANCE_MEMBERS, MEMBERS_PER_BATTLEGROUP } from "@mcoc/db/schema";
import { Badge } from "@mcoc/ui/badge";
import { PageTitle } from "@mcoc/ui/page-title";
import { ChevronRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { ImportExport } from "@/features/alliance/import-export";
import { AllianceHeader } from "@/features/alliance/alliance-settings";
import { AddMemberDialog, CreateAllianceForm, MemberRow } from "@/features/alliance/forms";
import { AccountsPanel, InvitesPanel } from "@/features/alliance/access-panel";
import { ClaimAllianceButton } from "@/features/alliance/claim-button";
import { getAdminAccess } from "@/features/alliance/permissions";
import {
  getAccess,
  getAlliance,
  type AccessOverview,
  type AllianceOverview,
} from "@/features/alliance/queries";
import { countByBattlegroup } from "@/features/alliance/schema";

export const metadata: Metadata = { title: "Admin" };
export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const access = await getAdminAccess();
  const canEdit = access.canManage;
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
        <section className="rounded-card border-line bg-surface flex flex-col gap-3 border p-4">
          <h2 className="heading text-fg text-[17px] font-bold">Create the alliance</h2>
          {!access.signedIn ? (
            <>
              <p className="text-body text-fg-muted">
                Sign in to create the alliance and become its admin.
              </p>
              <SignInLink next="/admin" />
            </>
          ) : (
            <>
              <p className="text-body text-fg-muted">
                Name the alliance first. Then add its {MAX_ALLIANCE_MEMBERS} players in{" "}
                {BATTLEGROUPS.length} battlegroups of {MEMBERS_PER_BATTLEGROUP}.
              </p>
              <CreateAllianceForm canEdit={access.canCreate} />
              {!access.canCreate && (
                <p className="text-small text-fg-muted">Creating an alliance is turned off here.</p>
              )}
            </>
          )}
        </section>
      </div>
    );
  }

  if (!canEdit) {
    const claimable = overview.alliance.ownerUserId === null && access.signedIn && access.canCreate;
    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
        <PageTitle>Admin</PageTitle>
        <section className="rounded-card border-line bg-surface flex flex-col gap-3 border p-4">
          <h2 className="heading text-fg text-[17px] font-bold">{overview.alliance.name}</h2>
          {!access.signedIn ? (
            <>
              <p className="text-body text-fg-muted">Sign in to manage the alliance.</p>
              <SignInLink next="/admin" />
            </>
          ) : claimable ? (
            <>
              <p className="text-body text-fg-muted">
                This alliance has no admin yet. Claim it to become its admin.
              </p>
              <ClaimAllianceButton />
            </>
          ) : (
            <p className="text-body text-fg-muted">
              Only the alliance admin can manage the alliance.
            </p>
          )}
        </section>
      </div>
    );
  }

  let accessOverview: AccessOverview = { invites: [], accounts: [] };
  try {
    accessOverview = await getAccess(overview.alliance.id);
  } catch (error) {
    console.error("Invites unavailable", error);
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
      <AllianceHeader
        allianceId={alliance.id}
        name={alliance.name}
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
          <Badge>{accessOverview.accounts.length} joined</Badge>
        </summary>
        <div className="border-line border-t">
          <AccountsPanel accounts={accessOverview.accounts} members={members} canEdit={canEdit} />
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

function SignInLink({ next }: { next: string }) {
  return (
    <Link
      href={`/login?next=${encodeURIComponent(next)}`}
      className="bg-accent text-on-accent min-h-touch-target inline-flex items-center self-start rounded-md px-4 text-[13px] font-semibold"
    >
      Sign in
    </Link>
  );
}
