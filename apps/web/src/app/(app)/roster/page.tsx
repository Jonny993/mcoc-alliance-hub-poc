import { championClassLabels } from "@mcoc/ui/champion-card";
import { Chip, ChipCount } from "@mcoc/ui/chip";
import { ClassIcon } from "@mcoc/ui/class-icon";
import { PageTitle } from "@mcoc/ui/page-title";
import Link from "next/link";
import type { Metadata } from "next";

import { getAlliance } from "@/features/alliance/queries";
import {
  applyRosterFilters,
  hasRosterFilters,
  parseRosterParams,
  rosterFacets,
  rosterQuery,
  rosterSortLabels,
  rosterSorts,
  sortRoster,
  type RosterParams,
} from "@/features/roster/filters";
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

  const filters: RosterParams = {
    member: member.id,
    stars: params.stars,
    rank: params.rank,
    ascension: params.ascension,
    championClass: params.championClass,
    toVerify: params.toVerify,
    playerView: params.playerView,
    sort: params.sort,
  };
  const facets = rosterFacets(roster);
  const shown = sortRoster(applyRosterFilters(roster, filters), filters.sort);
  const canEdit = canEditRoster(member.id);
  const verifyCount = roster.filter(needsVerification).length;

  /** Link that turns one filter on, or off when it is already on. */
  const toggle = (change: Partial<RosterParams>, key: keyof RosterParams) => ({
    pathname: "/roster",
    query: rosterQuery({
      ...filters,
      ...(filters[key] === change[key] ? { [key]: undefined } : change),
    }),
  });

  const rows = [
    {
      label: "Rarity",
      key: "stars" as const,
      active: filters.stars !== undefined,
      chips: facets.stars.map(({ value, count }) => ({
        id: `stars-${value}`,
        text: `${value}★`,
        count,
        on: filters.stars === value,
        change: { stars: value },
      })),
    },
    {
      label: "Rank",
      key: "rank" as const,
      active: filters.rank !== undefined,
      chips: facets.rank.map(({ value, count }) => ({
        id: `rank-${value}`,
        text: `R${value}`,
        count,
        on: filters.rank === value,
        change: { rank: value },
      })),
    },
    {
      label: "Ascension",
      key: "ascension" as const,
      active: filters.ascension !== undefined,
      chips: facets.ascension.map(({ value, count }) => ({
        id: `asc-${value}`,
        text: ascensionLabel(value),
        count,
        on: filters.ascension === value,
        change: { ascension: value },
      })),
    },
  ];

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <PageTitle>Roster</PageTitle>
        {filters.playerView ? (
          <Link
            href={{ pathname: "/roster", query: rosterQuery({ member: member.id }) }}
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
                query: rosterQuery({ member: member.id, playerView: true }),
              }}
              className="text-small text-accent-ink pb-2.5 underline"
            >
              Preview as player
            </Link>
          </div>
        )}
      </div>

      {filters.playerView && (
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
            .filter((row) => row.active || row.chips.length > 1)
            .map((row) => (
              <FilterRow key={row.key} label={row.label}>
                {row.chips.map((chip) => (
                  <Chip asChild key={chip.id}>
                    <Link
                      href={toggle(chip.change, row.key)}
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
          {(filters.championClass || facets.championClass.length > 1) && (
            <FilterRow label="Class">
              {facets.championClass.map(({ value, count }) => (
                <Chip asChild key={value}>
                  <Link
                    href={toggle({ championClass: value }, "championClass")}
                    scroll={false}
                    aria-current={filters.championClass === value ? "true" : undefined}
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
                  href={toggle({ toVerify: true }, "toVerify")}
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
            {rosterSorts.map((value) => (
              <Chip asChild key={value}>
                <Link
                  href={{ pathname: "/roster", query: rosterQuery({ ...filters, sort: value }) }}
                  scroll={false}
                  aria-current={(filters.sort ?? "best") === value ? "true" : undefined}
                >
                  {rosterSortLabels[value]}
                </Link>
              </Chip>
            ))}
          </FilterRow>
          {hasRosterFilters(filters) && (
            <Link
              href={{
                pathname: "/roster",
                query: rosterQuery({
                  member: member.id,
                  playerView: filters.playerView,
                  sort: filters.sort,
                }),
              }}
              scroll={false}
              className="text-small text-accent-ink self-start underline"
            >
              Clear filters
            </Link>
          )}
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
