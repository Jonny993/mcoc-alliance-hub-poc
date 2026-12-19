import { championClassLabels } from "@mcoc/ui/champion-card";
import { Chip, ChipCount } from "@mcoc/ui/chip";
import { ClassIcon } from "@mcoc/ui/class-icon";
import { PageTitle } from "@mcoc/ui/page-title";
import { ArrowDown, ArrowUp } from "lucide-react";
import Link from "next/link";
import type { Metadata } from "next";

import { getAlliance } from "@/features/alliance/queries";
import {
  applyRosterFilters,
  cycleSort,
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
import { MemberSelect } from "@/features/roster/member-select";
import { canEditRoster, resolveRosterMember } from "@/features/roster/permissions";
import { getChampionOptions, getRoster } from "@/features/roster/queries";
import { RosterBoard } from "@/features/roster/roster-board";
import { needsVerification } from "@/features/roster/import-merge";
import { ascensionLabel } from "@/features/roster/schema";
import type { ChampionOption, RosterCardData } from "@/features/roster/types";

export const metadata: Metadata = { title: "Roster" };
export const dynamic = "force-dynamic";

/** One row of filter chips with its name: stacked on a phone, side by side from the tablet up. */
function FilterRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1 md:flex-row md:items-center md:gap-3">
      <span className="text-small text-fg-muted shrink-0 md:w-24">{label}</span>
      <nav
        aria-label={`Filter by ${label.toLowerCase()}`}
        className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0 md:pb-0"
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

export default async function RosterPage({ searchParams }: PageProps<"/roster">) {
  const params = parseRosterParams(await searchParams);

  let members: Awaited<ReturnType<typeof getAlliance>> = null;
  try {
    members = await getAlliance();
  } catch (error) {
    console.error("Alliance unavailable", error);
    return (
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-4">
        <PageTitle>Roster</PageTitle>
        <Notice alert>The roster is not available right now. Try again in a moment.</Notice>
      </div>
    );
  }

  const member = members ? resolveRosterMember(members.members, params.member) : undefined;
  if (!members || !member) {
    return (
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-4">
        <PageTitle>Roster</PageTitle>
        <Notice>
          A roster belongs to a member of the alliance. Create the alliance and add its members in{" "}
          <Link href="/admin" className="text-accent-ink underline">
            Admin
          </Link>{" "}
          first.
        </Notice>
      </div>
    );
  }

  let roster: RosterCardData[] = [];
  let champions: ChampionOption[] = [];
  try {
    [roster, champions] = await Promise.all([getRoster(member.id), getChampionOptions()]);
  } catch (error) {
    console.error("Roster unavailable", error);
    return (
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-4">
        <PageTitle>Roster</PageTitle>
        <Notice alert>The roster is not available right now. Try again in a moment.</Notice>
      </div>
    );
  }

  const { filters, sort, playerView } = params;
  const facets = rosterFacets(roster);
  const shown = sortRoster(applyRosterFilters(roster, filters), sort);
  const canEdit = canEditRoster(member.id);
  const verifyCount = roster.filter(needsVerification).length;

  const link = (change: RosterQueryInput) => ({
    pathname: "/roster",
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
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <PageTitle>Roster</PageTitle>
        {playerView ? (
          <Link
            href={{ pathname: "/roster", query: rosterQuery({ member: member.id, filters, sort }) }}
            className="text-small text-accent-ink underline"
          >
            Exit player view
          </Link>
        ) : (
          <div className="flex flex-wrap items-end gap-3">
            <MemberSelect
              members={members.members.map((m) => ({
                id: m.id,
                name: m.inGameName,
                battlegroup: m.battlegroup,
              }))}
              selectedId={member.id}
            />
            <Link
              href={{
                pathname: "/roster",
                query: rosterQuery({ member: member.id, playerView: true, filters, sort }),
              }}
              className="text-small text-accent-ink pb-2.5 underline"
            >
              Preview as player
            </Link>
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
          Rosters are read-only here until accounts arrive. Run the app locally to edit them.
        </p>
      )}

      {roster.length > 0 && (
        <section aria-labelledby="roster-filters" className="flex flex-col gap-2">
          <h2
            id="roster-filters"
            className="text-caption text-fg-muted font-semibold tracking-[0.08em] uppercase"
          >
            Filters
          </h2>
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
                      <ChipCount>{chip.count}</ChipCount>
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
                    {championClassLabels[value]}
                    <ChipCount>{count}</ChipCount>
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
                </Link>
              </Chip>
            </FilterRow>
          )}
          <FilterRow label="Sort">
            {rosterSortKeys.map((key) => {
              const position = sort.findIndex((c) => c.key === key);
              const criterion = sort[position];
              const Arrow =
                (criterion?.direction ?? naturalDirection(key)) === "asc" ? ArrowUp : ArrowDown;
              return (
                <Chip asChild key={key}>
                  <Link
                    href={link({ sort: cycleSort(sort, key) })}
                    scroll={false}
                    aria-current={criterion ? "true" : undefined}
                    aria-label={
                      criterion
                        ? `${rosterSortLabels[key]}, priority ${position + 1}, ${criterion.direction === "asc" ? "ascending" : "descending"}`
                        : `Sort by ${rosterSortLabels[key]}`
                    }
                  >
                    {rosterSortLabels[key]}
                    {criterion && (
                      <>
                        <Arrow aria-hidden size={14} />
                        <ChipCount>{position + 1}</ChipCount>
                      </>
                    )}
                  </Link>
                </Chip>
              );
            })}
            <Link
              href={link({ sort: undefined })}
              scroll={false}
              className="text-small text-accent-ink self-center whitespace-nowrap underline"
            >
              Reset order
            </Link>
          </FilterRow>
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            {hasChangedFilters(filters) && (
              <Link
                href={link({ filters: defaultRosterFilters })}
                scroll={false}
                className="text-small text-accent-ink underline"
              >
                Reset filters
              </Link>
            )}
            {hasActiveFilters(filters) && (
              <Link
                href={link({ filters: noRosterFilters })}
                scroll={false}
                className="text-small text-accent-ink underline"
              >
                Show all
              </Link>
            )}
          </div>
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
      />

      <footer className="text-caption text-fg-muted mt-auto pt-6">
        Champion portraits © Kabam and Marvel, as published by the Marvel Contest of Champions Wiki
        (CC BY-SA). Not affiliated with Kabam or Marvel.
      </footer>
    </div>
  );
}
