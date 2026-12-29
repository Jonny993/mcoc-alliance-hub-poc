import type { Metadata } from "next";
import Link from "next/link";

import { ChampionCard, championClassLabels } from "@mcoc/ui/champion-card";
import { Button } from "@mcoc/ui/button";
import { Chip, ChipCount, ChipDot } from "@mcoc/ui/chip";
import { DetailsPrestige } from "@mcoc/ui/champion-details";
import { SectionTour } from "@/features/guide/section-tour";
import { tourRole } from "@/features/guide/tour-role";
import { GuideHelp } from "@/features/guide/guide-help";
import { PageTitle } from "@mcoc/ui/page-title";

import { ChampionDialog } from "@/features/catalog/champion-dialog";
import {
  catalogNaturalDirection,
  catalogPageSize,
  catalogQuery,
  catalogSortLabels,
  defaultCatalogSort,
  catalogSorts,
  parseCatalogFilters,
  sortCatalog,
} from "@/features/catalog/filters";
import { getAscensionLimits } from "@/features/game/queries";
import { prestigeTableFor } from "@/features/roster/prestige-data";
import { FilterRow } from "@/features/roster/filter-row";
import type { Neighbour } from "@/features/shared/details-nav";
import { FilterPending } from "@/features/shared/filter-pending";
import { LinkPending, LinkPendingOverlay } from "@/features/shared/link-pending";
import { SortChips, SortReset } from "@/features/shared/sort-chips";
import { SearchBox } from "@/features/catalog/search-box";
import { championPortraitUrl } from "@/lib/assets";
import { classDisplayOrder } from "@/lib/class-order";
import {
  getCatalog,
  getChampionDetail,
  type CatalogPage,
  type ChampionDetail,
} from "@/features/catalog/queries";

export const metadata: Metadata = { title: "Champions" };

export default async function ChampionsPage({ searchParams }: PageProps<"/commons/champions">) {
  const rawParams = await searchParams;
  const filters = parseCatalogFilters(rawParams);
  const requested = Number(Array.isArray(rawParams.show) ? rawParams.show[0] : rawParams.show);
  const show = Number.isFinite(requested) ? Math.max(requested, catalogPageSize) : catalogPageSize;

  const listFilters = {
    championClass: filters.championClass,
    query: filters.query,
    sort: filters.sort,
    show,
  };
  let catalog: CatalogPage | undefined;
  let detail: ChampionDetail | null = null;
  try {
    [catalog, detail] = await Promise.all([
      getCatalog({
        championClass: filters.championClass,
        query: filters.query,
        sort: filters.sort,
      }),
      filters.champion ? getChampionDetail(filters.champion) : Promise.resolve(null),
    ]);
  } catch (error) {
    console.error("Champion catalog unavailable", error);
  }

  const prestigeEntries = detail
    ? await prestigeTableFor(detail.championId, await getAscensionLimits(), detail.ascendable)
    : [];

  const hrefFor = (champion?: string) => {
    const query = new URLSearchParams(catalogQuery({ ...listFilters, champion })).toString();
    return query ? `/commons/champions?${query}` : "/commons/champions";
  };
  const sorted = catalog ? sortCatalog(catalog.champions, filters.sort) : [];
  const index = detail && catalog ? sorted.findIndex((c) => c.slug === detail.slug) : -1;
  const neighbour = (offset: number): Neighbour | undefined => {
    const champion = index >= 0 ? sorted[index + offset] : undefined;
    return champion ? { name: champion.name, href: hrefFor(champion.slug) } : undefined;
  };

  return (
    <div className="page-container">
      <SectionTour tour="champions" role={await tourRole()} />
      <div className="flex items-end justify-between gap-3">
        <PageTitle help={<GuideHelp topic="champions" />}>Champions</PageTitle>
        {catalog && (
          <p className="text-small text-fg-muted">
            <span className="text-body-strong text-fg">{catalog.total}</span>{" "}
            {filters.query ? "found" : "in the game"}
          </p>
        )}
      </div>

      <SearchBox
        key={`${filters.championClass ?? "all"}`}
        defaultValue={filters.query ?? ""}
        hidden={{ class: filters.championClass }}
      />

      <div className="flex flex-col gap-2">
        <FilterRow label="Class" labelFromTablet>
          <Chip asChild>
            <Link
              href={{
                pathname: "/commons/champions",
                query: catalogQuery({ query: filters.query, sort: filters.sort }),
              }}
              scroll={false}
              aria-current={filters.championClass ? undefined : "true"}
            >
              All
              {catalog && <ChipCount hideOnPhone>{catalog.total}</ChipCount>}
              <FilterPending selected />
            </Link>
          </Chip>
          {classDisplayOrder.map((cls) => (
            <Chip asChild key={cls}>
              <Link
                href={{
                  pathname: "/commons/champions",
                  query: catalogQuery({
                    championClass: cls,
                    query: filters.query,
                    sort: filters.sort,
                  }),
                }}
                aria-current={filters.championClass === cls ? "true" : undefined}
              >
                <ChipDot championClass={cls} />
                <span className="max-md:sr-only">{championClassLabels[cls]}</span>
                {catalog && <ChipCount hideOnPhone>{catalog.counts[cls] ?? 0}</ChipCount>}
                <FilterPending selected />
              </Link>
            </Chip>
          ))}
        </FilterRow>

        <FilterRow
          label="Sort"
          wrap
          labelClassName="max-md:text-caption max-md:font-semibold max-md:tracking-[0.08em] max-md:uppercase"
          action={
            <SortReset
              href={{
                pathname: "/commons/champions",
                query: catalogQuery({ ...listFilters, sort: undefined }),
              }}
            />
          }
        >
          <SortChips
            keys={catalogSorts}
            labels={catalogSortLabels}
            sort={filters.sort ?? defaultCatalogSort}
            natural={catalogNaturalDirection}
            hrefFor={(next) => ({
              pathname: "/commons/champions",
              query: catalogQuery({ ...listFilters, sort: next }),
            })}
          />
        </FilterRow>
      </div>

      {!catalog ? (
        <p
          role="alert"
          className="rounded-card border-line bg-surface text-body text-fg border p-4"
        >
          The champion catalog is not available right now. Try again in a moment.
        </p>
      ) : catalog.champions.length === 0 ? (
        <p className="rounded-card border-line bg-surface text-body text-fg-muted border p-4">
          No champion matches{filters.query ? ` “${filters.query}”` : ""}
          {filters.championClass ? ` in ${championClassLabels[filters.championClass]}` : ""}.
        </p>
      ) : (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(104px,1fr))] gap-3 md:grid-cols-[repeat(auto-fill,minmax(128px,1fr))]">
          {sorted.slice(0, show).map((champion) => (
            <li key={champion.slug}>
              <Link
                href={{
                  pathname: "/commons/champions",
                  query: catalogQuery({ ...listFilters, champion: champion.slug }),
                }}
                scroll={false}
                aria-label={`${champion.name}, ${championClassLabels[champion.championClass]}: show details`}
                className="rounded-card focus-visible:outline-accent-ink relative block focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                <ChampionCard
                  name={champion.name}
                  championClass={champion.championClass}
                  rarity={champion.maxRarity ? `${champion.maxRarity}★` : undefined}
                  imageUrl={championPortraitUrl(champion.slug)}
                  fallbackImageUrl={champion.imageUrl}
                  className="hover:border-accent-ink transition-colors"
                />
                <LinkPendingOverlay />
              </Link>
            </li>
          ))}
        </ul>
      )}

      {sorted.length > show && (
        <div className="flex justify-center">
          <Button asChild variant="secondary">
            <Link
              href={{
                pathname: "/commons/champions",
                query: catalogQuery({ ...listFilters, show: show + catalogPageSize }),
              }}
              scroll={false}
            >
              <LinkPending>Show more ({sorted.length - show})</LinkPending>
            </Link>
          </Button>
        </div>
      )}

      {detail && (
        <ChampionDialog
          key={detail.slug}
          champion={detail}
          portraitUrl={championPortraitUrl(detail.slug)}
          closeHref={hrefFor(undefined)}
          previous={neighbour(-1)}
          next={neighbour(1)}
          prestige={
            prestigeEntries.length > 0 ? <DetailsPrestige entries={prestigeEntries} /> : undefined
          }
        />
      )}
    </div>
  );
}
