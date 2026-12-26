import { PageTitle } from "@mcoc/ui/page-title";
import { SummaryBar } from "@mcoc/ui/summary-bar";
import { Eye, RotateCcw, X } from "lucide-react";
import Link from "next/link";
import type { Metadata, Route } from "next";

import { getAccess } from "@/features/auth/access";
import { getAlliance } from "@/features/alliance/queries";
import { battleDeckSteps } from "@/features/guide/content";
import { BATTLE_DECK_TUTORIAL, hasSeen } from "@/features/guide/flags";
import { tutorialImageUrls } from "@/lib/assets";
import {
  applyRosterFilters,
  defaultRosterFilters,
  hasActiveFilters,
  hasChangedFilters,
  noRosterFilters,
  naturalDirection,
  parseRosterParams,
  rosterFacets,
  rosterQuery,
  rosterSortKeys,
  rosterSortLabels,
  sortRoster,
  type RosterQueryInput,
} from "@/features/roster/filters";
import { ButtonLink } from "@/features/shared/button-link";
import { ActionLink } from "@/features/shared/action-link";
import { SortChips, SortReset } from "@/features/shared/sort-chips";
import { defaultAscensionLimits } from "@/features/game/limits";
import { getAscensionLimits } from "@/features/game/queries";
import { MemberSelect } from "@/features/roster/member-select";
import { previewRosterDeletion } from "@/features/roster/delete-roster";
import { mayDeleteRoster } from "@/features/auth/access-rules";
import { canEditRoster, resolveRosterMember } from "@/features/roster/permissions";
import { getChampionOptions, getRoster } from "@/features/roster/queries";
import { RosterBoard } from "@/features/roster/roster-board";
import { needsVerification } from "@/features/roster/import-merge";
import { formatPrestige, playerPrestige } from "@/features/roster/prestige";
import { FilterRow } from "@/features/roster/filter-row";
import { RosterFilterChips } from "@/features/roster/filter-chips";
import type { ChampionOption, RosterCardData } from "@/features/roster/types";

export const metadata: Metadata = { title: "Roster" };
export const dynamic = "force-dynamic";

function Notice({ children, alert = false }: { children: React.ReactNode; alert?: boolean }) {
  return (
    <p
      role={alert ? "alert" : undefined}
      className="rounded-card border-line bg-surface text-body text-fg-muted border p-4"
    >
      {children}
    </p>
  );
}

export default async function RosterPage({
  params: route,
  searchParams,
}: PageProps<"/[alliance]/roster">) {
  const { alliance: slug } = await route;
  const searchValues = await searchParams;
  const params = parseRosterParams(searchValues);

  let members: Awaited<ReturnType<typeof getAlliance>> = null;
  try {
    members = await getAlliance();
  } catch (error) {
    console.error("Alliance unavailable", error);
    return (
      <div className="page-container">
        <PageTitle>Roster</PageTitle>
        <Notice alert>The roster is not available right now. Try again in a moment.</Notice>
      </div>
    );
  }

  const access = await getAccess();
  // A plain member sees only their own roster: no choice of member, no preview.
  const ownOnly = access?.role === "member" && access.memberId !== null;
  const member = members
    ? resolveRosterMember(
        members.members,
        ownOnly
          ? (access?.memberId ?? undefined)
          : (params.member ?? access?.memberId ?? undefined),
      )
    : undefined;
  if (!members || !member) {
    return (
      <div className="page-container">
        <PageTitle>Roster</PageTitle>
        <Notice>
          A roster belongs to a member of the alliance. Enter one from{" "}
          <Link href="/dashboard" className="text-accent-ink underline">
            My alliances
          </Link>{" "}
          and make sure it has members.
        </Notice>
      </div>
    );
  }

  let roster: RosterCardData[] = [];
  let champions: ChampionOption[] = [];
  let ascensionLimits = defaultAscensionLimits;
  try {
    [roster, champions, ascensionLimits] = await Promise.all([
      getRoster(member.id),
      getChampionOptions(),
      getAscensionLimits(),
    ]);
  } catch (error) {
    console.error("Roster unavailable", error);
    return (
      <div className="page-container">
        <PageTitle>Roster</PageTitle>
        <Notice alert>The roster is not available right now. Try again in a moment.</Notice>
      </div>
    );
  }

  const facets = rosterFacets(roster);
  const { filters, sort } = parseRosterParams(searchValues);
  const playerView = ownOnly ? false : params.playerView;
  const shown = sortRoster(applyRosterFilters(roster, filters), sort);
  const canEdit = await canEditRoster(member.id);
  const deletion =
    canEdit && !playerView && mayDeleteRoster(access?.role)
      ? { memberName: member.inGameName, preview: await previewRosterDeletion(member.id) }
      : undefined;
  const tutorialSeen = canEdit && (await hasSeen(BATTLE_DECK_TUTORIAL));
  const verifyCount = roster.filter(needsVerification).length;
  const prestige = playerPrestige(roster);

  const link = (change: RosterQueryInput) => ({
    pathname: `/${slug}/roster` as Route,
    query: rosterQuery({ member: member.id, playerView, filters, sort, ...change }),
  });

  return (
    <div className="page-container">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <PageTitle>Roster</PageTitle>
        {ownOnly ? null : playerView ? (
          <ButtonLink
            size="sm"
            href={{
              pathname: `/${slug}/roster` as Route,
              query: rosterQuery({ member: member.id, filters, sort }),
            }}
          >
            <Eye aria-hidden /> Exit<span className="max-md:hidden"> player view</span>
          </ButtonLink>
        ) : (
          <div className="flex items-end gap-3 max-md:w-full md:flex-wrap">
            <MemberSelect
              members={members.members.map((m) => ({
                id: m.id,
                name: m.inGameName,
                battlegroup: m.battlegroup,
              }))}
              selectedId={member.id}
            />
            <ButtonLink
              size="md"
              href={{
                pathname: `/${slug}/roster` as Route,
                query: rosterQuery({
                  member: member.id,
                  playerView: true,
                  filters,
                  sort,
                }),
              }}
            >
              <Eye aria-hidden /> Preview<span className="max-md:hidden"> as player</span>
            </ButtonLink>
          </div>
        )}
      </div>

      {playerView && (
        <p className="rounded-card border-line bg-surface text-small text-fg-muted border p-3">
          Player view of <span className="text-fg">{member.inGameName}</span>: this is how a player
          sees their own roster, without the choice of member.
        </p>
      )}

      {!canEdit && (
        <p className="rounded-card border-line bg-surface text-small text-fg-muted border p-3">
          You can read this roster. Only the player and the officers can change it.
        </p>
      )}

      {roster.length > 0 && (
        <section aria-labelledby="roster-filters" className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-3">
            <h2
              id="roster-filters"
              className="text-caption text-fg-muted font-semibold tracking-[0.08em] uppercase"
            >
              Filters
            </h2>
            <div className="flex flex-wrap justify-end gap-2">
              {hasChangedFilters(filters) && (
                <ActionLink
                  href={link({ filters: defaultRosterFilters })}
                  icon={<RotateCcw aria-hidden size={16} />}
                >
                  Reset filters
                </ActionLink>
              )}
              {hasActiveFilters(filters) && (
                <ActionLink
                  href={link({ filters: noRosterFilters })}
                  icon={<X aria-hidden size={16} />}
                >
                  Show all
                </ActionLink>
              )}
            </div>
          </div>
          <RosterFilterChips
            pathname={`/${slug}/roster`}
            member={member.id}
            playerView={Boolean(playerView)}
            sort={sort}
            filters={filters}
            facets={facets}
            verifyCount={verifyCount}
          />
          <FilterRow label="Sort" wrap action={<SortReset href={link({ sort: undefined })} />}>
            <SortChips
              keys={rosterSortKeys}
              labels={rosterSortLabels}
              sort={sort}
              natural={naturalDirection}
              hrefFor={(next) => link({ sort: next })}
            />
          </FilterRow>
        </section>
      )}

      <RosterBoard
        // Remount when the member changes, so no dialog state leaks across rosters.
        key={member.id}
        memberId={member.id}
        entries={shown}
        total={roster.length}
        champions={champions}
        existing={roster.map((e) => ({ championId: e.championId, stars: e.stars }))}
        canEdit={canEdit}
        deletion={deletion}
        ascensionLimits={ascensionLimits}
        tutorial={{
          seen: tutorialSeen,
          imageUrls: tutorialImageUrls(battleDeckSteps.flatMap((step) => step.image ?? [])),
        }}
      />

      <footer className="text-caption text-fg-muted mt-auto pt-6">
        Champion portraits © Kabam and Marvel, as published by the Marvel Contest of Champions Wiki
        (CC BY-SA). Not affiliated with Kabam or Marvel.
      </footer>

      {prestige.value !== null && (
        <SummaryBar
          label={`Prestige · top ${prestige.counted}`}
          value={formatPrestige(prestige.value)}
          note={prestige.missing > 0 ? `${prestige.missing} without data` : undefined}
          count={roster.length}
          aria-label="Prestige of the whole roster"
        />
      )}
    </div>
  );
}
