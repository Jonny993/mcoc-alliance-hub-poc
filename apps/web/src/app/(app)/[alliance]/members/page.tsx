import {
  BATTLEGROUPS,
  MAX_ALLIANCE_MEMBERS,
  MAX_PLAYERS_PER_ACCOUNT,
  MEMBERS_PER_BATTLEGROUP,
} from "@mcoc/db/schema";
import { cn } from "@mcoc/ui/lib/cn";
import { NavTabs } from "@mcoc/ui/nav-tabs";
import { ColorGroup } from "@mcoc/ui/color-group";
import { PageTitle } from "@mcoc/ui/page-title";
import { GuideHelp } from "@/features/guide/guide-help";
import type { Metadata, Route } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";

import { getMyAlliances, getViewer } from "@/features/auth/access";
import { mayDemote } from "@/features/auth/access-rules";
import { requirePlanner } from "@/features/auth/guard";
import { SectionTour } from "@/features/guide/section-tour";
import {
  AccountsPanel,
  InvitesPanel,
  type SamePersonChoice,
} from "@/features/alliance/access-panel";
import { isDisabledIn } from "@/features/alliance/disable";
import { DisabledMembers } from "@/features/alliance/disabled-members";
import { CopyPlayersButton } from "@/features/alliance/copy-dialog";
import { AddMemberDialog, MemberRow } from "@/features/alliance/forms";
import { personColor } from "@/features/alliance/person-color";
import { placeInColumns } from "@/features/alliance/place-in-columns";
import { ImportExportDialog } from "@/features/alliance/import-export-dialog";
import { canManageAlliance } from "@/features/alliance/permissions";
import {
  getAccessOverview,
  getAlliance,
  getDisabledMembers,
  type AccessOverview,
  type AllianceOverview,
  type DisabledMemberRow,
} from "@/features/alliance/queries";
import { countByBattlegroup } from "@/features/alliance/schema";
import { allianceTitle } from "@/features/alliance/title";
import { LinkPending } from "@/features/shared/link-pending";
import { RefreshButton } from "@/features/shared/refresh-button";

export const metadata: Metadata = { title: "Members & invites" };
export const dynamic = "force-dynamic";

/** The players of the alliance; officers and the hub admin also manage them and their invites. */
export default async function MembersPage({
  params,
  searchParams,
}: PageProps<"/[alliance]/members">) {
  const { alliance: slug } = await params;
  const query = await searchParams;
  await requirePlanner(slug);
  let canEdit = false;
  const viewer = await getViewer();

  let overview: AllianceOverview | null = null;
  // Removed players are the hub admin's business only: officers just see them gone.
  let disabled: DisabledMemberRow[] = [];
  let access: AccessOverview = { invites: [], accounts: [] };
  try {
    overview = await getAlliance();
    canEdit = overview !== null && (await canManageAlliance(overview.alliance.id));
    if (overview && canEdit) access = await getAccessOverview(overview.alliance.id);
    if (overview && viewer.hubAdmin) disabled = await getDisabledMembers(overview.alliance.id);
  } catch (error) {
    console.error("Members unavailable", error);
    return (
      <div className="page-container">
        <PageTitle>Members</PageTitle>
        <p
          role="alert"
          className="rounded-card border-line bg-surface text-body text-fg border p-4"
        >
          The members are not available right now. Try again in a moment.
        </p>
      </div>
    );
  }
  if (!overview) redirect("/dashboard");

  const { alliance, members } = overview;
  // The hub admin may copy players into any other alliance that was not deleted.
  const copyDestinations = viewer.hubAdmin
    ? (await getMyAlliances())
        .filter((entry) => entry.id !== alliance.id)
        .map((entry) => ({ id: entry.id, title: allianceTitle(entry.tag, entry.name) }))
    : [];
  const counts = countByBattlegroup(members);
  const linked = new Set(members.map((member) => member.userId));
  // A hub admin enters without a player: offer to say which one they are.
  const canClaim =
    viewer.hubAdmin &&
    viewer.userId !== null &&
    !linked.has(viewer.userId) &&
    !(await isDisabledIn(alliance.id, viewer.userId));
  const waiting = access.accounts.filter((account) => !linked.has(account.userId));
  const tab =
    canEdit && query.tab === "invites"
      ? "invites"
      : viewer.hubAdmin && query.tab === "disabled"
        ? "disabled"
        : "players";
  const battlegroup = BATTLEGROUPS.find((bg) => String(bg) === query.bg) ?? 1;
  // Officers first, then linked players before the ones nobody is linked to, then by name.
  const inGroup = members
    .filter((member) => member.battlegroup === battlegroup)
    .sort(
      (a, b) =>
        Number(b.role !== "member") - Number(a.role !== "member") ||
        Number(b.userId !== null) - Number(a.userId !== null) ||
        a.inGameName.localeCompare(b.inGameName, undefined, { sensitivity: "base" }),
    );
  const full = counts[battlegroup] >= MEMBERS_PER_BATTLEGROUP;
  // Accounts that play several players: one block when they share this battlegroup.
  // The player an account has had longest comes first: the others were added to it later.
  const playersOf = (userId: string) =>
    members
      .filter((member) => member.userId === userId)
      .sort((a, b) => (a.linkedAt?.getTime() ?? 0) - (b.linkedAt?.getTime() ?? 0) || a.id - b.id);
  const accountChoices: SamePersonChoice[] = [];
  for (const userId of new Set(
    members.flatMap((member) => (member.userId ? [member.userId] : [])),
  )) {
    const players = playersOf(userId);
    // An officer cannot add players to their own account; the hub admin may.
    if (players.length >= MAX_PLAYERS_PER_ACCOUNT || (!viewer.hubAdmin && userId === viewer.userId))
      continue;
    accountChoices.push({
      otherId: players[0]!.id,
      label: players.map((player) => `${player.inGameName} (BG${player.battlegroup})`).join(" + "),
    });
  }
  const rendered = new Set<number>();
  const rowFor = (member: (typeof members)[number], inBlock = false, cellClass?: string) => (
    <MemberRow
      key={member.id}
      member={member}
      members={members}
      canEdit={canEdit}
      canClaim={canClaim}
      locked={!mayDemote(viewer, member)}
      copyDestinations={copyDestinations}
      inBlock={inBlock}
      cellClass={cellClass}
      path={path}
      {...(member.userId
        ? {
            color: personColor(member.userId),
            siblings: playersOf(member.userId)
              .filter((other) => other.id !== member.id && other.battlegroup !== member.battlegroup)
              .map((other) => ({
                id: other.id,
                name: other.inGameName,
                battlegroup: other.battlegroup,
              })),
          }
        : { samePersonChoices: accountChoices })}
    />
  );
  const path = `/${slug}/members`;

  return (
    <div className="page-container">
      <SectionTour tour="members" role="officer" />
      <div className="flex items-end justify-between gap-3">
        <PageTitle help={<GuideHelp topic="members" />}>Members</PageTitle>
        <p className="text-small text-fg-muted">
          <span className="text-body-strong text-fg">{members.length}</span> /{" "}
          {MAX_ALLIANCE_MEMBERS} members
        </p>
      </div>
      {canEdit && (
        <NavTabs
          label="Members sections"
          current={tab}
          items={[
            { id: "players", href: path, label: "Players" },
            {
              id: "invites",
              href: `${path}?tab=invites`,
              label: waiting.length > 0 ? `Invites (${waiting.length})` : "Invites",
            },
            ...(viewer.hubAdmin
              ? [
                  {
                    id: "disabled",
                    href: `${path}?tab=disabled`,
                    label: disabled.length > 0 ? `Disabled (${disabled.length})` : "Disabled",
                  },
                ]
              : []),
          ]}
          renderLink={({ item, ...props }) => (
            <Link {...props} href={item.href as Route}>
              <LinkPending>{item.label}</LinkPending>
            </Link>
          )}
        />
      )}

      {tab === "players" ? (
        <>
          <nav aria-label="Battlegroups" className="flex gap-2">
            {BATTLEGROUPS.map((bg) => (
              <Link
                key={bg}
                href={`${path}?bg=${bg}` as Route}
                aria-current={bg === battlegroup ? "true" : undefined}
                className="border-line rounded-card hover:border-accent-ink aria-[current=true]:border-accent-ink aria-[current=true]:bg-accent-soft flex min-w-0 flex-1 items-center justify-between gap-2 border px-3 py-2 max-[359px]:flex-col max-[359px]:gap-0 md:min-w-24 md:flex-none md:gap-3 md:px-4"
              >
                <span className="heading font-bold">BG{bg}</span>
                <span className="text-small text-fg-muted tabular-nums">
                  <LinkPending>
                    {counts[bg]}/{MEMBERS_PER_BATTLEGROUP}
                  </LinkPending>
                </span>
              </Link>
            ))}
          </nav>
          {canEdit && (
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2" data-tour="members-tools">
                <ImportExportDialog
                  allianceId={alliance.id}
                  canEdit={canEdit}
                  hasMembers={members.length > 0}
                  full={members.length >= MAX_ALLIANCE_MEMBERS}
                />
                {copyDestinations.length > 0 && (
                  <CopyPlayersButton members={members} destinations={copyDestinations} />
                )}
              </div>
              <div data-tour="member-add">
                <AddMemberDialog
                  key={battlegroup}
                  allianceId={alliance.id}
                  battlegroup={battlegroup}
                  canAdd={!full}
                  reason={`Battlegroup ${battlegroup} is full (${MEMBERS_PER_BATTLEGROUP} members)`}
                />
              </div>
            </div>
          )}
          <section
            aria-label={`Battlegroup ${battlegroup}`}
            className="rounded-card border-line bg-surface overflow-hidden border"
          >
            {inGroup.length === 0 ? (
              <p className="text-small text-fg-muted px-4 py-3">No members yet.</p>
            ) : (
              <ul className="min-[1800px]:grid min-[1800px]:grid-cols-2 [&>li:first-child]:border-t-0">
                {(() => {
                  // Players of one person who share this battlegroup come first, each as a block
                  // with its players one under the other, then everybody else. On a wide screen the
                  // rows are in two columns and a block takes as many rows as it has, so the row
                  // beside it keeps its own height.
                  const blocks: { userId: string; players: (typeof members)[number][] }[] = [];
                  const singles: (typeof members)[number][] = [];
                  for (const member of inGroup) {
                    if (rendered.has(member.id)) continue;
                    const together = member.userId
                      ? inGroup.filter((other) => other.userId === member.userId)
                      : [];
                    if (together.length < 2) {
                      singles.push(member);
                      continue;
                    }
                    together.forEach((other) => rendered.add(other.id));
                    blocks.push({ userId: member.userId!, players: together });
                  }
                  const cells = placeInColumns([
                    ...blocks.map((block) => block.players.length + 1),
                    ...singles.map(() => 1),
                  ]);
                  // Where a cell sits decides its borders: the first column has the divider, the
                  // first row has the border of the card above it.
                  const edges = (index: number) =>
                    cn(
                      cells[index]!.column === 0 && "min-[1800px]:border-r",
                      cells[index]!.row === 0 && "min-[1800px]:border-t-0",
                    );
                  return [
                    ...blocks.map((block, index) => {
                      // The same person's other players, in another battlegroup: one link to the first.
                      const elsewhere = playersOf(block.userId).filter(
                        (other) => other.battlegroup !== battlegroup,
                      );
                      const [first] = elsewhere;
                      const groups = [
                        ...new Set(elsewhere.map((other) => `BG${other.battlegroup}`)),
                      ];
                      return (
                        <ColorGroup
                          key={`person-${block.userId}`}
                          color={personColor(block.userId)}
                          data-tour="person-group"
                          label={`One person · ${block.players.length} players here`}
                          className={cn(
                            block.players.length > 2
                              ? "min-[1800px]:row-span-4"
                              : "min-[1800px]:row-span-3",
                            edges(index),
                          )}
                          headerClassName="min-[1800px]:h-16"
                          note={
                            first && (
                              <Link
                                href={`${path}?bg=${first.battlegroup}#member-${first.id}` as Route}
                                className="text-accent-ink font-medium whitespace-nowrap"
                              >
                                +{elsewhere.length} in {groups.join(", ")} ›
                              </Link>
                            )
                          }
                        >
                          {block.players.map((other) => rowFor(other, true))}
                        </ColorGroup>
                      );
                    }),
                    ...singles.map((member, index) =>
                      rowFor(member, false, edges(blocks.length + index)),
                    ),
                  ];
                })()}
              </ul>
            )}
          </section>
        </>
      ) : tab === "disabled" ? (
        <section
          aria-label="Disabled members"
          className="rounded-card border-line bg-surface overflow-hidden border"
        >
          <DisabledMembers rows={disabled} members={members} />
        </section>
      ) : (
        <>
          <section
            aria-label="Waiting to be linked"
            className="rounded-card border-line bg-surface overflow-hidden border"
          >
            <div className="flex items-center justify-between gap-2 px-4 py-3">
              <h2 className="heading text-fg text-card-heading font-bold">Waiting to be linked</h2>
              <RefreshButton label="Refresh the waiting list" />
            </div>
            <AccountsPanel
              accounts={waiting}
              members={members}
              allianceId={alliance.id}
              canEdit={canEdit}
              lockedIds={members.filter((m) => !mayDemote(viewer, m)).map((m) => m.id)}
            />
          </section>
          <section
            aria-label="Invite links"
            className="rounded-card border-line bg-surface flex flex-col gap-3 overflow-hidden border pt-3"
          >
            <h2 className="heading text-fg text-card-heading px-4 font-bold">Invite links</h2>
            <InvitesPanel invites={access.invites} />
          </section>
        </>
      )}
    </div>
  );
}
