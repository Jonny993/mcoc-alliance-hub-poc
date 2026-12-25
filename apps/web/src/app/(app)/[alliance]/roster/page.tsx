import { championClassLabels } from "@mcoc/ui/champion-card";
import { Chip, ChipCount } from "@mcoc/ui/chip";
import { ClassIcon } from "@mcoc/ui/class-icon";
import { cn } from "@mcoc/ui/lib/cn";
import { PageTitle } from "@mcoc/ui/page-title";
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
  toggleValue,
  type RosterFilters,
  type RosterQueryInput,
} from "@/features/roster/filters";
import { compareClasses } from "@/lib/class-order";
import { ButtonLink } from "@/features/shared/button-link";
import { ActionLink } from "@/features/shared/action-link";
import { FilterPending } from "@/features/shared/filter-pending";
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
import { ascensionLabel } from "@/features/roster/schema";
import type { ChampionOption, RosterCardData } from "@/features/roster/types";

export const metadata: Metadata = { title: "Roster" };
export const dynamic = "force-dynamic";

/** One row of filter chips with its name: stacked on a phone, side by side from the tablet up. */
function FilterRow({
  label,
  children,
  action,
  wrap = false,
}: {
  label: string;
  children: React.ReactNode;
  /** A button at the end of the label (on a phone, at the right of its row). */
  action?: React.ReactNode;
  /** Chips go on to the next line instead of scrolling sideways. */
  wrap?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1 md:flex-row md:items-start md:gap-3">
      <div className="flex items-center justify-between gap-2 md:contents">
        {/* As tall as one row of chips, so the name stays level with the first row. */}
        <span className="text-small text-fg-muted flex shrink-0 items-center md:h-9 md:w-24">
          {label}
        </span>
        {action && <span className="md:order-last">{action}</span>}
      </div>
      <nav
        aria-label={`Filter by ${label.toLowerCase()}`}
        className={cn(
          "flex gap-2 md:mx-0 md:flex-wrap md:px-0 md:pb-0",
          wrap ? "flex-wrap" : "no-scrollbar -mx-4 overflow-x-auto px-4 pb-1",
        )}
      >
        {children}
      </nav>
    </div>
  );
}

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
  const params = parseRosterParams(await searchParams);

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

  const { filters, sort } = params;
  const playerView = ownOnly ? false : params.playerView;
  const facets = rosterFacets(roster);
  const shown = sortRoster(applyRosterFilters(roster, filters), sort);
  const canEdit = await canEditRoster(member.id);
  const deletion =
    canEdit && !playerView && mayDeleteRoster(access?.role)
      ? { memberName: member.inGameName, preview: await previewRosterDeletion(member.id) }
      : undefined;
  const tutorialSeen = canEdit && (await hasSeen(BATTLE_DECK_TUTORIAL));
  const verifyCount = roster.filter(needsVerification).length;

  const link = (change: RosterQueryInput) => ({
    pathname: `/${slug}/roster` as Route,
    query: rosterQuery({ member: member.id, playerView, filters, sort, ...change }),
  });
  /** Link that adds a value to a filter, or removes it when it is already there: filters combine. */
  const toggle = <K extends "stars" | "rank" | "ascension" | "championClasses">(
    key: K,
    value: RosterFilters[K][number],
    order: (a: RosterFilters[K][number], b: RosterFilters[K][number]) => number,
  ) => link({ filters: { ...filters, [key]: toggleValue(filters[key], value, order) } });
  const descending = (a: number, b: number) => b - a;

  const rows = [
    {
      label: "Rarity",
      key: "stars" as const,
      chips: facets.stars.map(({ value, count }) => ({
        id: `stars-${value}`,
        text: `${value}★`,
        count,
        on: filters.stars.includes(value),
        href: toggle("stars", value, descending),
      })),
    },
    {
      label: "Rank",
      key: "rank" as const,
      chips: facets.rank.map(({ value, count }) => ({
        id: `rank-${value}`,
        text: `R${value}`,
        count,
        on: filters.rank.includes(value),
        href: toggle("rank", value, descending),
      })),
    },
    {
      label: "Ascension",
      key: "ascension" as const,
      chips: facets.ascension.map(({ value, count }) => ({
        id: `asc-${value}`,
        text: ascensionLabel(value),
        count,
        on: filters.ascension.includes(value),
        href: toggle("ascension", value, descending),
      })),
    },
  ];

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
                query: rosterQuery({ member: member.id, playerView: true, filters, sort }),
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
          {rows
            .filter((row) => row.chips.length > 1 || row.chips.some((chip) => chip.on))
            .map((row) => (
              <FilterRow key={row.key} label={row.label}>
                {row.chips.map((chip) => (
                  <Chip asChild key={chip.id}>
                    <Link
                      href={chip.href}
                      scroll={false}
                      aria-current={chip.on ? "true" : undefined}
                    >
                      {chip.text}
                      <ChipCount hideOnPhone>{chip.count}</ChipCount>
                      <FilterPending selected={!chip.on} />
                    </Link>
                  </Chip>
                ))}
              </FilterRow>
            ))}
          {(filters.championClasses.length > 0 || facets.championClass.length > 1) && (
            <FilterRow label="Class">
              {facets.championClass.map(({ value, count }) => (
                <Chip asChild key={value}>
                  <Link
                    href={toggle("championClasses", value, compareClasses)}
                    scroll={false}
                    aria-current={filters.championClasses.includes(value) ? "true" : undefined}
                  >
                    <ClassIcon championClass={value} size={14} />
                    <span className="max-md:sr-only">{championClassLabels[value]}</span>
                    <ChipCount hideOnPhone>{count}</ChipCount>
                    <FilterPending selected={!filters.championClasses.includes(value)} />
                  </Link>
                </Chip>
              ))}
            </FilterRow>
          )}
          {(filters.toVerify || verifyCount > 0) && (
            <FilterRow label="Check">
              <Chip asChild>
                <Link
                  href={link({ filters: { ...filters, toVerify: !filters.toVerify } })}
                  scroll={false}
                  aria-current={filters.toVerify ? "true" : undefined}
                >
                  To verify
                  <ChipCount>{verifyCount}</ChipCount>
                  <FilterPending selected={!filters.toVerify} />
                </Link>
              </Chip>
            </FilterRow>
          )}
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
    </div>
  );
}
