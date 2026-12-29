import "server-only";

import { gameDate, loadPeriods, periodAt, periodOrder } from "@mcoc/game-data/calendar";
import { Card } from "@mcoc/ui/card";
import { cn } from "@mcoc/ui/lib/cn";
import { Notice } from "@mcoc/ui/notice";
import type { Route } from "next";
import Link from "next/link";

import {
  getChampionCatalog,
  getKnownTags,
  getPeriodGlobals,
  type SeasonGlobals,
} from "@/features/defense/queries";
import { GlobalEditor } from "@/features/defense/season-forms";
import { seasonLabel } from "@/features/defense/types";
import { getPeriodTierSettings } from "@/features/war/queries";
import { TierSettingsEditor } from "@/features/war/war-forms";
import { db } from "@/lib/db";

import { PeriodDialog } from "./period-forms";

const sources = { kabam: "from Kabam", estimated: "estimated", manual: "typed" } as const;

/** What every alliance shares: the calendar, and the globals and bans of each period. */
export async function CalendarSettings({
  requested,
  canEditDates,
}: {
  requested: number;
  canEditDates: boolean;
}) {
  let data;
  try {
    const all = (await loadPeriods(db())).sort((a, b) => periodOrder(a) - periodOrder(b));
    const now = new Date();
    const current = periodAt(all, now);
    // What is over is of no use here any more.
    const periods = all.filter((p) => p === current || (p.endsOn ?? p.startsOn) > gameDate(now));
    const selected = periods.find((p) => p.id === requested) ?? current ?? periods[0];
    const [globals, tags, catalog, tiers] = await Promise.all([
      selected ? getPeriodGlobals(selected.id) : Promise.resolve<SeasonGlobals>({}),
      getKnownTags(),
      getChampionCatalog(),
      getPeriodTierSettings(selected?.id ?? 0),
    ]);
    data = { all, current, periods, selected, globals, tags, catalog, tiers };
  } catch (error) {
    console.error("War calendar unavailable", error);
    return <Notice role="alert">The war calendar is not available right now.</Notice>;
  }
  const { all, current, periods, selected, globals, tags, catalog, tiers } = data;
  const last = all.at(-1);
  return (
    <>
      <Card title="War calendar" data-tour="war-calendar">
        <p className="text-small text-fg-muted">
          Wars start Wednesday, Friday and Sunday. The dates are read every day from Kabam&apos;s
          announcements. Pick a period to see its globals and bans.
        </p>
        <ul className="flex flex-col gap-2">
          {periods.map((period) => (
            <li key={period.id} className="flex items-center gap-2">
              <Link
                href={{ pathname: "/commons/game-settings" as Route, query: { period: period.id } }}
                aria-current={period.id === selected?.id ? "true" : undefined}
                className={cn(
                  "border-line hover:border-accent-ink flex min-w-0 flex-1 flex-col rounded-md border px-3 py-2",
                  "aria-[current=true]:border-accent-ink aria-[current=true]:bg-accent-soft",
                )}
              >
                <span className="text-body-strong text-fg">
                  {seasonLabel(period)}
                  {period === current && " · now"}
                </span>
                <span className="text-small text-fg-muted">
                  {period.startsOn} → {period.endsOn ?? "?"} · {sources[period.source]}
                </span>
              </Link>
              {canEditDates && <PeriodDialog period={period} />}
            </li>
          ))}
        </ul>
        {canEditDates && last && (
          <div>
            <PeriodDialog
              add
              period={{
                number: last.kind === "off_season" ? last.number + 1 : last.number,
                kind: last.kind === "off_season" ? "season" : "off_season",
                startsOn: last.endsOn ?? last.startsOn,
                endsOn: null,
                attackersPerMember: last.attackersPerMember,
              }}
            />
          </div>
        )}
      </Card>

      {selected && (
        <>
          <h2 className="heading text-fg-muted text-caption font-bold tracking-[0.1em] uppercase">
            Globals and bans · {seasonLabel(selected)}
          </h2>
          {(["defense", "attack"] as const).map((side) => (
            <GlobalEditor
              key={`${side}-${selected.id}`}
              periodId={selected.id}
              side={side}
              global={globals[side]}
              tags={tags}
              catalog={catalog}
              canEdit
            />
          ))}
          <TierSettingsEditor
            key={`tiers-${selected.id}`}
            periodId={selected.id}
            tiers={tiers}
            catalog={catalog}
            canEdit
          />
        </>
      )}
    </>
  );
}
