import { championClassLabels } from "@mcoc/ui/champion-card";
import { Button } from "@mcoc/ui/button";
import { Chip, ChipCount, ChipDot } from "@mcoc/ui/chip";
import { PageTitle } from "@mcoc/ui/page-title";
import { GuideHelp } from "@/features/guide/guide-help";
import { RelicCard } from "@mcoc/ui/relic-card";
import { Gem, X } from "lucide-react";
import type { Metadata, Route } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

import { SectionTour } from "@/features/guide/section-tour";
import { tourRole } from "@/features/guide/tour-role";
import { SearchBox } from "@/features/catalog/search-box";
import {
  activeFilterCount,
  defaultRelicSort,
  filterRelics,
  isStatcast,
  parseRelicParams,
  relicNaturalDirection,
  relicPageSize,
  relicQuery,
  relicSortLabels,
  relicSorts,
  type RelicParams,
  type RelicSummary,
} from "@/features/relics/filters";
import { getRelicDetail, getRelics, type RelicDetail } from "@/features/relics/queries";
import { RelicDialog } from "@/features/relics/relic-dialog";
import { StatSelect } from "@/features/relics/stat-select";
import { rarityLabel, shortStat } from "@/features/relics/values";
import { FilterRow } from "@/features/roster/filter-row";
import { RosterFilters } from "@/features/roster/roster-filters";
import { ActionLink } from "@/features/shared/action-link";
import type { Neighbour } from "@/features/shared/details-nav";
import { FilterPending } from "@/features/shared/filter-pending";
import { LinkPending, LinkPendingOverlay } from "@/features/shared/link-pending";
import { SortChips, SortReset } from "@/features/shared/sort-chips";
import { effectIconUrl, relicImageUrl } from "@/lib/assets";

export const metadata: Metadata = { title: "Relics" };

function href(params: RelicParams): Route {
  const query = new URLSearchParams(relicQuery(params)).toString();
  return (query ? `/commons/relics?${query}` : "/commons/relics") as Route;
}

const iconUrl = (icon: string | null) => (icon ? effectIconUrl(icon) : undefined);

function FilterChip({
  to,
  selected,
  count,
  children,
}: {
  to: Route;
  selected: boolean;
  count: number;
  children: ReactNode;
}) {
  return (
    <Chip asChild>
      <Link href={to} scroll={false} aria-current={selected ? "true" : undefined}>
        {children}
        <ChipCount hideOnPhone>{count}</ChipCount>
        <FilterPending selected />
      </Link>
    </Chip>
  );
}

export default async function RelicsPage({ searchParams }: PageProps<"/commons/relics">) {
  const { relic: openId, ...params } = parseRelicParams(await searchParams);
  // A new filter starts from the first page of the list.
  const filters = { ...params, show: undefined };

  let all: RelicSummary[] | undefined;
  let detail: RelicDetail | null = null;
  try {
    [all, detail] = await Promise.all([
      getRelics(),
      openId ? getRelicDetail(openId) : Promise.resolve(null),
    ]);
  } catch (error) {
    console.error("Relic catalog unavailable", error);
  }

  const { relics, facets } = filterRelics(all ?? [], params);
  const show = params.show ?? relicPageSize;
  const active = activeFilterCount(params);

  const open = detail ? all?.find((relic) => relic.sourceId === openId) : undefined;
  const index = open ? relics.indexOf(open) : -1;
  const neighbour = (offset: number): Neighbour | undefined => {
    const relic = index >= 0 ? relics[index + offset] : undefined;
    return (
      relic && {
        name: relic.name,
        shortName: offset < 0 ? "Previous" : "Next",
        href: href({ ...params, relic: relic.sourceId }),
      }
    );
  };
  const family = (relic: RelicSummary) =>
    isStatcast(relic) && relic.abilities[0]
      ? `${relic.championClass}|${relic.abilities[0].name}|${relic.image}`
      : `${relic.sourceId}`;
  const versions = open
    ? (all ?? [])
        .filter((relic) => family(relic) === family(open))
        .flatMap((relic) => {
          const second = relic.abilities[1];
          return second
            ? [
                {
                  sourceId: relic.sourceId,
                  stat: second.name,
                  icon: second.icon,
                  iconUrl: iconUrl(second.icon),
                  href: href({ ...params, relic: relic.sourceId }),
                },
              ]
            : [];
        })
    : [];

  const clearFilters = active > 0 && (
    <ActionLink
      href={href({ relicClass: params.relicClass, query: params.query, sort: params.sort })}
      icon={<X aria-hidden size={16} />}
    >
      Clear filters
    </ActionLink>
  );

  return (
    <div className="page-container">
      <SectionTour tour="relics" role={await tourRole()} />
      <div className="flex items-end justify-between gap-3">
        <PageTitle help={<GuideHelp topic="relics" />}>Relics</PageTitle>
        {all && (
          <div className="flex items-end gap-4">
            {/* Beside the title there is room for it: showing it moves nothing. On a phone it is next to the filter button. */}
            {clearFilters && <span className="phone:hidden -my-1">{clearFilters}</span>}
            <p className="text-small text-fg-muted">
              <span className="text-body-strong text-fg">{relics.length}</span>{" "}
              {relics.length === all.length ? "in the game" : "found"}
            </p>
          </div>
        )}
      </div>

      <SearchBox
        defaultValue={params.query ?? ""}
        label="Search by name or stat"
        openParam="relic"
        hidden={{ class: params.relicClass, type: params.type }}
      />

      {!all ? (
        <p
          role="alert"
          className="rounded-card border-line bg-surface text-body text-fg border p-4"
        >
          The relic catalog is not available right now. Try again in a moment.
        </p>
      ) : (
        <>
          <div className="flex flex-col gap-2">
            <FilterRow label="Class" labelFromTablet>
              <FilterChip
                to={href({ ...filters, relicClass: undefined })}
                selected={!params.relicClass}
                count={facets.total.relicClass}
              >
                All
              </FilterChip>
              {facets.relicClass.map(({ value, count }) => (
                <FilterChip
                  key={value}
                  to={href({ ...filters, relicClass: value })}
                  selected={params.relicClass === value}
                  count={count}
                >
                  {value === "all" ? (
                    <Gem aria-hidden className="size-3.5" />
                  ) : (
                    <ChipDot championClass={value} />
                  )}
                  <span className="max-md:sr-only">
                    {value === "all" ? "Any class" : championClassLabels[value]}
                  </span>
                </FilterChip>
              ))}
            </FilterRow>

            <RosterFilters active={active} phoneActions actions={clearFilters}>
              <FilterRow label="Type">
                <FilterChip
                  to={href({ ...filters, type: undefined })}
                  selected={!params.type}
                  count={facets.total.type}
                >
                  All
                </FilterChip>
                {facets.type.map(({ value, count }) => (
                  <FilterChip
                    key={value}
                    to={href({
                      ...filters,
                      type: value,
                      // Only a Statcast has a main and a second stat.
                      ...(isStatcast({ relicType: value })
                        ? {}
                        : { main: undefined, second: undefined }),
                    })}
                    selected={params.type === value}
                    count={count}
                  >
                    {value}
                  </FilterChip>
                ))}
              </FilterRow>
              <FilterRow label="Rarity">
                <FilterChip
                  to={href({ ...filters, rarity: undefined })}
                  selected={!params.rarity}
                  count={facets.total.rarity}
                >
                  All
                </FilterChip>
                {facets.rarity.map(({ value, count }) => (
                  <FilterChip
                    key={value}
                    to={href({ ...filters, rarity: value })}
                    selected={params.rarity === value}
                    count={count}
                  >
                    {value}★
                  </FilterChip>
                ))}
              </FilterRow>
              {(!params.type || isStatcast({ relicType: params.type })) && (
                <div className="flex gap-3 md:pl-27">
                  {(
                    [
                      ["Main stat", "main"],
                      ["Second stat", "second"],
                    ] as const
                  ).map(([label, key]) => (
                    <StatSelect
                      key={key}
                      label={label}
                      value={params[key]}
                      anyHref={href({ ...filters, [key]: undefined })}
                      options={facets[key].map(({ value, count }) => ({
                        value,
                        count,
                        href: href({ ...filters, [key]: value }),
                      }))}
                    />
                  ))}
                </div>
              )}
              <FilterRow
                label="Sort"
                wrap
                action={<SortReset href={href({ ...params, sort: undefined })} />}
              >
                <SortChips
                  keys={relicSorts}
                  labels={relicSortLabels}
                  sort={params.sort ?? defaultRelicSort}
                  natural={relicNaturalDirection}
                  hrefFor={(sort) => href({ ...params, sort })}
                />
              </FilterRow>
            </RosterFilters>
          </div>

          {relics.length === 0 ? (
            <p className="rounded-card border-line bg-surface text-body text-fg-muted border p-4">
              No relic matches{params.query ? ` “${params.query}”` : ""}
              {active > 0 || params.relicClass ? " with these filters" : ""}.
            </p>
          ) : (
            <ul className="grid grid-cols-[repeat(auto-fill,minmax(104px,1fr))] gap-3 md:grid-cols-[repeat(auto-fill,minmax(170px,1fr))]">
              {relics.slice(0, show).map((relic) => {
                const effects = relic.boosts.map((boost) => ({
                  name: isStatcast(relic) ? shortStat(boost.name) : boost.name,
                  icon: boost.icon ?? undefined,
                  iconUrl: iconUrl(boost.icon),
                }));
                return (
                  <li key={relic.sourceId}>
                    <Link
                      href={href({ ...params, relic: relic.sourceId })}
                      scroll={false}
                      prefetch={false}
                      aria-label={`${relic.name}: show details`}
                      className="rounded-card focus-visible:outline-accent-ink relative block h-full focus-visible:outline-2 focus-visible:outline-offset-2"
                    >
                      <RelicCard
                        name={relic.name}
                        championClass={relic.championClass}
                        type={relic.relicType}
                        rarity={rarityLabel(relic.rarities)}
                        imageUrl={relic.image ? relicImageUrl(relic.image) : null}
                        prestige={relic.topPrestige?.toLocaleString("en-US")}
                        champions={relic.champions}
                        className="hover:border-accent-ink transition-colors"
                        {...(isStatcast(relic) ? { stats: effects } : { effects })}
                      />
                      <LinkPendingOverlay />
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}

          {relics.length > show && (
            <div className="flex justify-center">
              <Button asChild variant="secondary">
                <Link href={href({ ...params, show: show + relicPageSize })} scroll={false}>
                  <LinkPending>Show more ({relics.length - show})</LinkPending>
                </Link>
              </Button>
            </div>
          )}
        </>
      )}

      {open && detail && (
        <RelicDialog
          // Versions of one relic share the dialog, so side and signature stay while comparing.
          key={family(open)}
          relic={open}
          detail={detail}
          imageUrl={open.image ? relicImageUrl(open.image) : null}
          strikerIconUrl={effectIconUrl("striker")}
          versions={isStatcast(open) ? versions : []}
          closeHref={href(params)}
          previous={neighbour(-1)}
          next={neighbour(1)}
        />
      )}
    </div>
  );
}
