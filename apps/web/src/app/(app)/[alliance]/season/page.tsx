import { PageTitle } from "@mcoc/ui/page-title";
import { GuideHelp } from "@/features/guide/guide-help";
import type { Metadata, Route } from "next";
import Link from "next/link";

import { loadPeriods, periodAt, periodOrder } from "@mcoc/game-data/calendar";

import { getAlliance } from "@/features/alliance/queries";
import { isHubAdmin } from "@/features/alliance/permissions";
import { requirePlanner } from "@/features/auth/guard";
import { Participation } from "@/features/calendar/participation";
import { ensureCalendar } from "@/features/calendar/sync";
import { canPlanDefense } from "@/features/defense/permissions";
import { SectionTour } from "@/features/guide/section-tour";
import {
  getChampionCatalog,
  getKnownTags,
  getSeasonGlobals,
  getSeasonPeriod,
  getSeasons,
  type SeasonGlobals,
} from "@/features/defense/queries";
import { GlobalEditor, SeasonSettings, StartSeason } from "@/features/defense/season-forms";
import { seasonLabel } from "@/features/defense/types";
import { getTierSettings } from "@/features/war/queries";
import { TierSettingsEditor } from "@/features/war/war-forms";

import { db } from "@/lib/db";

export const metadata: Metadata = { title: "War season" };
export const dynamic = "force-dynamic";

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="page-container">
      <PageTitle help={<GuideHelp topic="season" />}>War season</PageTitle>
      {children}
    </div>
  );
}

export default async function SeasonPage({ params }: PageProps<"/[alliance]/season">) {
  const { alliance: slug } = await params;
  await requirePlanner(slug);
  let data;
  try {
    const overview = await getAlliance();
    if (overview) {
      await ensureCalendar(overview.alliance);
      const seasons = await getSeasons(overview.alliance.id);
      const current = seasons.find((s) => !s.closed) ?? seasons[0];
      const [globals, tags, catalog, tiers, period] = await Promise.all([
        current ? getSeasonGlobals(current.id) : Promise.resolve<SeasonGlobals>({}),
        getKnownTags(),
        getChampionCatalog(),
        current ? getTierSettings(current.id) : Promise.resolve([]),
        current ? getSeasonPeriod(current.id) : undefined,
      ]);
      const { playsSeason, playsOffSeason } = overview.alliance;
      const onNow = periodAt(await loadPeriods(db()), new Date());
      /** Typed by hand past the one going on: nothing opens until it is corrected. */
      const ahead =
        current && !current.closed && onNow && periodOrder(current) > periodOrder(onNow)
          ? onNow
          : undefined;
      data = {
        ahead,
        seasons,
        current,
        globals,
        tags,
        catalog,
        tiers,
        period,
        playsSeason,
        playsOffSeason,
      };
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
  const hubAdmin = await isHubAdmin();
  const { seasons, current, globals, tags, catalog, tiers, period, ahead } = data;
  /** Its dates come from the game calendar: nothing to type here. */
  const onCalendar = Boolean(period?.startsOn) && !ahead;
  const open = seasons.find((s) => !s.closed);
  const past = seasons.filter((s) => s.id !== current?.id);

  return (
    <Shell>
      <SectionTour tour="season" role="officer" />
      {!canEdit && (
        <p className="rounded-card border-line bg-surface text-small text-fg-muted border p-3">
          Only officers can change which wars the alliance plays.
        </p>
      )}
      <section
        aria-label="Current season"
        className="rounded-card border-line bg-surface flex flex-col gap-3 border p-4"
      >
        <div className="flex items-center gap-3">
          <h2 className="heading text-card-heading min-w-0 font-bold">
            {current ? seasonLabel(current) : "No season yet"}
            {current?.closed && (
              <span className="text-fg-muted text-small ml-2 font-normal">closed</span>
            )}
          </h2>
          <div className="ml-auto shrink-0">
            <StartSeason latest={current} open={open} canEdit={hubAdmin && !onCalendar} />
          </div>
        </div>
        {ahead && (
          <p role="alert" className="text-small text-danger">
            The game calendar says this is {seasonLabel(ahead)}. Wars do not open by themselves
            until the Admin corrects the number.
          </p>
        )}
        {!current ? (
          <p className="text-body text-fg-muted">
            The first season starts by itself when the game calendar says so.
          </p>
        ) : onCalendar ? (
          <p className="text-small text-fg-muted">
            {current.startsOn} → {current.endsOn ?? "?"} · {current.plannedWars} wars. The dates
            follow the game calendar, the same for every alliance.
            {canEdit && (
              <>
                {" "}
                <Link data-back href="/commons/game-settings" className="text-accent-ink underline">
                  Globals and bans are in Game settings
                </Link>
              </>
            )}
          </p>
        ) : (
          <SeasonSettings key={current.id} season={current} canEdit={hubAdmin} />
        )}
      </section>

      <Participation
        playsSeason={data.playsSeason}
        playsOffSeason={data.playsOffSeason}
        canEdit={canEdit}
      />

      {current && period && (
        <>
          {(["defense", "attack"] as const).map((side) => (
            <GlobalEditor
              key={`${side}-${period.id}`}
              periodId={period.id}
              side={side}
              global={globals[side]}
              tags={tags}
              catalog={catalog}
              canEdit={false}
            />
          ))}
          <TierSettingsEditor
            key={`tiers-${period.id}`}
            periodId={period.id}
            tiers={tiers}
            catalog={catalog}
            canEdit={false}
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
                  data-back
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
