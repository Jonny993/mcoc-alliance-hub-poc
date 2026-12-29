import { Notice } from "@mcoc/ui/notice";
import { SectionTour } from "@/features/guide/section-tour";
import { GuideHelp } from "@/features/guide/guide-help";
import { PageTitle } from "@mcoc/ui/page-title";
import { MovedNotice } from "@/features/war/moved-notice";
import { cn } from "@mcoc/ui/lib/cn";
import type { Metadata, Route } from "next";
import Link from "next/link";

import { rememberedValue } from "@/features/alliance/default-battlegroup";
import { RememberBattlegroup } from "@/features/alliance/remember-battlegroup";
import { LinkPending } from "@/features/shared/link-pending";

import { DefenseBoard } from "@/features/defense/defense-board";
import { canPlanDefense } from "@/features/defense/permissions";
import { PlayersPanel } from "@/features/defense/players-panel";
import { GlobalMark } from "@mcoc/ui/global-mark";
import { loadDefensePage } from "@/features/defense/queries";
import { SeasonImport } from "@/features/defense/season-import";
import { seasonLabel } from "@/features/defense/types";
import { NotifyPlan } from "@/features/notifications/notify-plan";
import { getPlanSummary } from "@/features/notifications/plans";
import { WarPushNotice } from "@/features/notifications/war-push-notice";
import { globalIconUrl } from "@/lib/assets";

export const metadata: Metadata = { title: "Defense" };
export const dynamic = "force-dynamic";

const toNumber = (value: string | string[] | undefined) => {
  const parsed = Number(Array.isArray(value) ? value[0] : value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : undefined;
};

export default async function DefensePage({
  params: route,
  searchParams,
}: PageProps<"/[alliance]/defense">) {
  const { alliance: slug } = await route;
  const params = await searchParams;
  const data = await loadDefensePage(toNumber(params.season), toNumber(params.bg));
  const shell = (children: React.ReactNode) => (
    <div className="page-container">
      <PageTitle help={<GuideHelp topic="defense" />}>Defense</PageTitle>
      {children}
    </div>
  );

  if (data.kind === "error") {
    return shell(
      <Notice role="alert">The defense is not available right now. Try again in a moment.</Notice>,
    );
  }
  if (data.kind === "no-alliance") {
    return shell(
      <Notice>
        The defense belongs to an alliance. Enter one from{" "}
        <Link href="/dashboard" className="text-accent-ink underline">
          My alliances
        </Link>{" "}
        and make sure it has members.
      </Notice>,
    );
  }
  if (data.kind === "no-season") {
    if (!(await canPlanDefense())) {
      return shell(<Notice>No season yet. An officer has to start one.</Notice>);
    }
    return shell(
      <Notice>
        No season has been started yet. Start one in{" "}
        <Link data-back href={`/${slug}/season` as Route} className="text-accent-ink underline">
          War season
        </Link>{" "}
        to plan its defense.
      </Notice>,
    );
  }

  const {
    seasons,
    season,
    allianceName,
    battlegroup,
    memberId,
    defenders,
    globals,
    members,
    counts,
    nodeEffects,
    moved,
  } = data;
  // Only the open season can be planned; past seasons are there to look at.
  const canEdit = (await canPlanDefense()) && !season.closed;
  const planGroups = canEdit ? await getPlanSummary("defense-plan", season.id) : null;
  const here = defenders.filter((defender) => defender.battlegroup === battlegroup);
  const href = (query: { season?: number; bg?: number }) => ({
    pathname: `/${slug}/defense` as Route,
    query: { season: query.season ?? season.id, bg: query.bg ?? battlegroup },
  });
  const targetCounts = [1, 2, 3].map(
    (bg) => defenders.filter((defender) => defender.battlegroup === bg).length,
  ) as [number, number, number];

  return shell(
    <>
      <SectionTour tour="defense" role={(await canPlanDefense()) ? "officer" : "member"} />
      {/* Only a battlegroup asked for in the address is a choice worth keeping. */}
      {params.bg !== undefined && (
        <RememberBattlegroup value={rememberedValue(memberId, battlegroup)} />
      )}
      <WarPushNotice />
      {!(await canPlanDefense()) && <Notice>Only officers can change the defense.</Notice>}
      {canEdit && <MovedNotice moved={moved} />}
      {season.closed && (
        <Notice>
          {seasonLabel(season)} is closed: its defense is shown for reference and cannot be changed.
        </Notice>
      )}

      <nav
        aria-label="Seasons"
        className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0"
      >
        {seasons.map((s) => (
          <Link
            key={s.id}
            href={href({ season: s.id })}
            aria-current={s.id === season.id ? "true" : undefined}
            className="border-line text-small hover:border-accent-ink aria-[current=true]:border-accent-ink aria-[current=true]:bg-accent-soft rounded-full border px-3 py-1.5 whitespace-nowrap"
          >
            <LinkPending>
              {seasonLabel(s)}
              {s.closed ? "" : " · open"}
            </LinkPending>
          </Link>
        ))}
      </nav>

      {globals.defense && (
        <section
          aria-label="Defense global"
          className="border-accent-ink/40 bg-accent-soft rounded-card flex flex-col gap-1 border p-3"
        >
          <p className="text-small flex flex-wrap items-center gap-x-2 font-semibold">
            <GlobalMark src={globalIconUrl()} className="size-5" />
            <span>{globals.defense.name}</span>
            {/* On a phone the name keeps the whole first row and the details take the next one. */}
            <span className="text-fg-muted font-normal max-md:basis-full">
              <span className="max-md:hidden">· </span>
              {seasonLabel(season)} ·{" "}
              {globals.defense.championIds.length > 0
                ? `${globals.defense.championIds.length} champions`
                : `defenders with the tag ${globals.defense.tag}`}
            </span>
          </p>
          {globals.defense.lines.map((line) => (
            <p key={line} className="text-small text-fg-muted">
              {line}
            </p>
          ))}
        </section>
      )}

      <nav aria-label="Battlegroups" className="flex gap-2">
        {[1, 2, 3].map((bg) => (
          <Link
            key={bg}
            href={href({ bg })}
            aria-current={bg === battlegroup ? "true" : undefined}
            className={cn(
              "border-line rounded-card hover:border-accent-ink flex min-w-0 flex-1 items-center justify-between gap-2 border px-3 py-2 max-[359px]:flex-col max-[359px]:gap-0 md:min-w-24 md:flex-none md:gap-3 md:px-4",
              "aria-[current=true]:border-accent-ink aria-[current=true]:bg-accent-soft",
            )}
          >
            <span className="heading font-bold">BG{bg}</span>
            <span className="text-small text-fg-muted tabular-nums">
              <LinkPending>{targetCounts[bg - 1]}/50</LinkPending>
            </span>
          </Link>
        ))}
      </nav>

      <DefenseBoard
        // A fresh board per season and group, so no open panel carries over.
        key={`${season.id}-${battlegroup}`}
        seasonId={season.id}
        battlegroup={battlegroup}
        allianceName={allianceName}
        season={season}
        members={members}
        defenders={here}
        canEdit={canEdit}
        nodeEffects={nodeEffects}
        notifyAction={
          planGroups && (
            <NotifyPlan
              kind="defense-plan"
              id={season.id}
              label={seasonLabel(season)}
              battlegroup={battlegroup}
              groups={planGroups}
            />
          )
        }
        defenseGlobal={globals.defense}
        globalIcon={globalIconUrl()}
      />

      {canEdit && seasons.length > 1 && (
        <SeasonImport
          seasonId={season.id}
          battlegroup={battlegroup}
          sources={seasons.filter((s) => s.id !== season.id)}
          counts={Object.fromEntries(counts)}
          targetCounts={targetCounts}
        />
      )}

      {/* Rosters are for planning: a read-only viewer has none to show. */}
      {canEdit && (
        <PlayersPanel
          members={members}
          defenders={here}
          defenseGlobal={globals.defense}
          globalIcon={globalIconUrl()}
        />
      )}
    </>,
  );
}
