import { Search } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { ChampionCard, championClassLabels } from "@mcoc/ui/champion-card";
import { Chip, ChipCount, ChipDot } from "@mcoc/ui/chip";
import { PageTitle } from "@mcoc/ui/page-title";
import { championClasses } from "@mcoc/db/schema";

import { ChampionDialog, type Neighbour } from "@/features/catalog/champion-dialog";
import { catalogQuery, parseCatalogFilters } from "@/features/catalog/filters";
import {
  getCatalog,
  getChampionDetail,
  type CatalogPage,
  type ChampionDetail,
} from "@/features/catalog/queries";

export const metadata: Metadata = { title: "Champions" };

const WIKI_URL = "https://marvel-contestofchampions.fandom.com";

export default async function ChampionsPage({ searchParams }: PageProps<"/champions">) {
  const filters = parseCatalogFilters(await searchParams);

  const listFilters = { championClass: filters.championClass, query: filters.query };
  let catalog: CatalogPage | undefined;
  let detail: ChampionDetail | null = null;
  try {
    [catalog, detail] = await Promise.all([
      getCatalog(listFilters),
      filters.champion ? getChampionDetail(filters.champion) : Promise.resolve(null),
    ]);
  } catch (error) {
    console.error("Champion catalog unavailable", error);
  }

  const hrefFor = (champion?: string) => {
    const query = new URLSearchParams(catalogQuery({ ...listFilters, champion })).toString();
    return query ? `/champions?${query}` : "/champions";
  };
  const index = detail && catalog ? catalog.champions.findIndex((c) => c.slug === detail.slug) : -1;
  const neighbour = (offset: number): Neighbour | undefined => {
    const champion = index >= 0 ? catalog?.champions[index + offset] : undefined;
    return champion ? { name: champion.name, href: hrefFor(champion.slug) } : undefined;
  };

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-4">
      <div className="flex items-end justify-between gap-3">
        <PageTitle>Champions</PageTitle>
        {catalog && (
          <p className="text-small text-fg-muted">
            <span className="text-body-strong text-fg">{catalog.total}</span>{" "}
            {filters.query ? "found" : "in the game"}
          </p>
        )}
      </div>

      <form role="search" action="/champions" className="flex">
        {filters.championClass && (
          <input type="hidden" name="class" value={filters.championClass} />
        )}
        <label className="rounded-card border-line bg-surface text-fg-muted focus-within:border-accent-ink flex h-11 flex-1 items-center gap-2.5 border px-3.5">
          <Search aria-hidden className="size-[18px]" />
          <span className="sr-only">Search by name</span>
          <input
            type="search"
            name="q"
            defaultValue={filters.query ?? ""}
            placeholder="Search by name"
            maxLength={60}
            className="text-body text-fg placeholder:text-fg-muted min-w-0 flex-1 bg-transparent outline-none"
          />
        </label>
      </form>

      <nav
        aria-label="Filter by class"
        className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0"
      >
        <Chip asChild>
          <Link
            href={{ pathname: "/champions", query: catalogQuery({ query: filters.query }) }}
            scroll={false}
            aria-current={filters.championClass ? undefined : "true"}
          >
            All
            {catalog && <ChipCount>{catalog.total}</ChipCount>}
          </Link>
        </Chip>
        {championClasses.map((cls) => (
          <Chip asChild key={cls}>
            <Link
              href={{
                pathname: "/champions",
                query: catalogQuery({ championClass: cls, query: filters.query }),
              }}
              aria-current={filters.championClass === cls ? "true" : undefined}
            >
              <ChipDot championClass={cls} />
              {championClassLabels[cls]}
              {catalog && <ChipCount>{catalog.counts[cls] ?? 0}</ChipCount>}
            </Link>
          </Chip>
        ))}
      </nav>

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
          {catalog.champions.map((champion) => (
            <li key={champion.slug}>
              <Link
                href={{
                  pathname: "/champions",
                  query: catalogQuery({ ...listFilters, champion: champion.slug }),
                }}
                scroll={false}
                aria-label={`${champion.name}, ${championClassLabels[champion.championClass]}: show details`}
                className="rounded-card focus-visible:outline-accent-ink block focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                <ChampionCard
                  name={champion.name}
                  championClass={champion.championClass}
                  rarity={champion.maxRarity ? `${champion.maxRarity}★` : undefined}
                  imageUrl={champion.imageUrl}
                  className="hover:border-accent-ink transition-colors"
                />
              </Link>
            </li>
          ))}
        </ul>
      )}

      {detail && (
        <ChampionDialog
          key={detail.slug}
          champion={detail}
          closeHref={hrefFor(undefined)}
          previous={neighbour(-1)}
          next={neighbour(1)}
        />
      )}

      <p className="text-caption text-fg-muted">
        Champion list from the{" "}
        <a
          href={WIKI_URL}
          className="text-accent-ink underline"
          target="_blank"
          rel="noopener noreferrer"
        >
          Marvel Contest of Champions Wiki
        </a>{" "}
        (CC BY-SA), updated on every deploy. Rarity is the highest available. Not affiliated with
        Kabam or Marvel.
      </p>
    </div>
  );
}
