import { PageTitle } from "@mcoc/ui/page-title";
import type { Metadata, Route } from "next";
import Link from "next/link";

import { getViewer } from "@/features/auth/access";
import { getAlliance } from "@/features/alliance/queries";
import { AdminTabs } from "@/features/defense/admin-tabs";
import { canPlanDefense } from "@/features/defense/permissions";
import {
  getChampionCatalog,
  getKnownTags,
  getSeasonGlobals,
  getSeasons,
  type SeasonGlobals,
} from "@/features/defense/queries";
import { GlobalEditor, SeasonSettings, StartSeason } from "@/features/defense/season-forms";
import { seasonLabel } from "@/features/defense/types";
import { getTierSettings } from "@/features/war/queries";
import { TierSettingsEditor } from "@/features/war/war-forms";

export const metadata: Metadata = { title: "War season" };
export const dynamic = "force-dynamic";

async function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      {/* Officers come here from war and defense: for them this is not part of Admin. */}
      <PageTitle>{(await getViewer()).hubAdmin ? "Admin" : "War season"}</PageTitle>
      <AdminTabs current="season" />
      {children}
    </div>
  );
}

export default async function SeasonAdminPage({ params }: PageProps<"/[alliance]/season">) {
  const { alliance: slug } = await params;
  let data;
  try {
    const overview = await getAlliance();
    if (overview) {
      const seasons = await getSeasons(overview.alliance.id);
      const current = seasons.find((s) => !s.closed) ?? seasons[0];
      const [globals, tags, catalog, tiers] = await Promise.all([
        current ? getSeasonGlobals(current.id) : Promise.resolve<SeasonGlobals>({}),
        getKnownTags(),
        getChampionCatalog(),
        current ? getTierSettings(current.id) : Promise.resolve([]),
      ]);
      data = { seasons, current, globals, tags, catalog, tiers };
    }
  } catch (error) {
    console.error("Season admin unavailable", error);
    return (
      <Shell>
        <p role="alert" className="rounded-card border-line bg-surface text-body border p-4">
          The war season is not available right now. Try again in a moment.
        </p>
      </Shell>
    );
  }

  if (!data) {
    return (
      <Shell>
        <p className="rounded-card border-line bg-surface text-body text-fg-muted border p-4">
          Enter an alliance from My alliances first.
        </p>
      </Shell>
    );
  }

  const canEdit = await canPlanDefense();
  const { seasons, current, globals, tags, catalog, tiers } = data;
  const open = seasons.find((s) => !s.closed);
  const past = seasons.filter((s) => s.id !== current?.id);

  return (
    <Shell>
      {!canEdit && (
        <p className="rounded-card border-line bg-surface text-small text-fg-muted border p-3">
          Only officers can change the war season.
        </p>
      )}
      <section
        aria-label="Current season"
        className="rounded-card border-line bg-surface flex flex-col gap-3 border p-4"
      >
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="heading text-[17px] font-bold">
            {current ? seasonLabel(current) : "No season yet"}
            {current?.closed && (
              <span className="text-fg-muted text-small ml-2 font-normal">closed</span>
            )}
          </h2>
          <div className="ml-auto">
            <StartSeason latest={current} open={open} canEdit={canEdit} />
          </div>
        </div>
        {current ? (
          <SeasonSettings key={current.id} season={current} canEdit={canEdit} />
        ) : (
          <p className="text-body text-fg-muted">
            Start the first season to plan its defense. Starting the next one closes the open one
            and copies its defense and globals.
          </p>
        )}
      </section>

      {current && (
        <>
          <GlobalEditor
            key={`defense-${current.id}`}
            seasonId={current.id}
            side="defense"
            global={globals.defense}
            tags={tags}
            catalog={catalog}
            canEdit={canEdit && !current.closed}
          />
          <GlobalEditor
            key={`attack-${current.id}`}
            seasonId={current.id}
            side="attack"
            global={globals.attack}
            tags={tags}
            catalog={catalog}
            canEdit={canEdit && !current.closed}
          />
          <TierSettingsEditor
            key={`tiers-${current.id}`}
            seasonId={current.id}
            tiers={tiers}
            catalog={catalog}
            canEdit={canEdit && !current.closed}
          />
        </>
      )}

      {past.length > 0 && (
        <section aria-label="Past seasons" className="flex flex-col gap-2">
          <h2 className="heading text-fg-muted text-caption font-bold tracking-[0.1em] uppercase">
            Past seasons
          </h2>
          <ul className="flex flex-col gap-1">
            {past.map((season) => (
              <li key={season.id}>
                <Link
                  href={{ pathname: `/${slug}/defense` as Route, query: { season: season.id } }}
                  className="border-line hover:border-accent-ink text-small flex items-center justify-between rounded-md border px-3 py-2"
                >
                  <span>{seasonLabel(season)}</span>
                  <span className="text-fg-muted">
                    {season.startsOn ?? "?"} → {season.endsOn ?? "?"} · view defense
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </Shell>
  );
}
