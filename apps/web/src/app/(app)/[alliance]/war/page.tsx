import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@mcoc/ui/accordion";
import { ChampionAvatar } from "@mcoc/ui/champion-avatar";
import { GlobalMark } from "@mcoc/ui/global-mark";
import { cn } from "@mcoc/ui/lib/cn";
import { Notice } from "@mcoc/ui/notice";
import { SectionTour } from "@/features/guide/section-tour";
import { GuideHelp } from "@/features/guide/guide-help";
import { PageTitle } from "@mcoc/ui/page-title";
import { MovedNotice } from "@/features/war/moved-notice";
import { Ban } from "lucide-react";
import type { Metadata, Route } from "next";
import { headers } from "next/headers";
import Link from "next/link";

import { rememberedValue } from "@/features/alliance/default-battlegroup";
import { RememberBattlegroup } from "@/features/alliance/remember-battlegroup";
import { LinkPending } from "@/features/shared/link-pending";

import { canPlanDefense } from "@/features/defense/permissions";
import { seasonLabel } from "@/features/defense/types";
import { getFightVideos } from "@/features/videos/queries";
import { loadWarPage } from "@/features/war/queries";
import {
  exportTitle,
  opponentName,
  warLabel,
  warResultLabels,
  type ChampionLite,
} from "@/features/war/types";
import { AttackStatus, ResultPrompt } from "@/features/war/attack-status";
import { attackStartsAt, warAwaitingResult } from "@/features/war/rules";
import { NoWarYet } from "@/features/war/no-war-yet";
import { OpenWar, ReopenWar, WarSettings } from "@/features/war/war-forms";
import { quickFillSteps } from "@/features/guide/content";
import { hasSeen, QUICK_FILL_GUIDE } from "@/features/guide/flags";
import { WarBoard } from "@/features/war/war-board";
import { WarPicker } from "@/features/war/war-picker";
import { AttackQuestion } from "@/features/attack-check/attack-question";
import { JoinedPlayers } from "@/features/attack-check/joined-players";
import { getAttackCheck } from "@/features/attack-check/queries";
import { NotifyPlan } from "@/features/notifications/notify-plan";
import { getPlanSummary } from "@/features/notifications/plans";
import { WarPushNotice } from "@/features/notifications/war-push-notice";
import { prefersAmPm } from "@/lib/clock";
import { globalIconUrl, tutorialImageUrls } from "@/lib/assets";

export const metadata: Metadata = { title: "War plan" };
export const dynamic = "force-dynamic";

const toNumber = (value: string | string[] | undefined) => {
  const parsed = Number(Array.isArray(value) ? value[0] : value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : undefined;
};

/** A champion as a round portrait only; the name is the accessible label and the hover title. */
function BanAvatar({ champion, banned }: { champion: ChampionLite; banned: boolean }) {
  return (
    <span
      role="img"
      aria-label={champion.name}
      title={champion.name}
      className="relative inline-flex shrink-0"
    >
      <ChampionAvatar {...champion} className="size-11" />
      {banned && (
        <Ban
          aria-hidden
          strokeWidth={3}
          className="text-danger bg-bg absolute -right-1 -bottom-1 size-4 rounded-full"
        />
      )}
    </span>
  );
}

/** Portraits of champions (bans, or the champions immune to bans), looked up by id. */
function BanAvatars({
  label,
  tone,
  ids,
  champions,
  collapsible = false,
}: {
  label: string;
  tone: "danger" | "muted";
  collapsible?: boolean;
  ids: readonly number[];
  champions: readonly ChampionLite[];
}) {
  const list = ids
    .map((id) => champions.find((c) => c.id === id))
    .filter((c): c is ChampionLite => c !== undefined);
  const avatars =
    list.length === 0 ? (
      <span className="text-small text-fg-muted">none</span>
    ) : (
      list.map((champion) => (
        <BanAvatar key={champion.id} champion={champion} banned={tone === "danger"} />
      ))
    );
  const labelClass = cn(
    "text-caption font-bold tracking-[0.1em] uppercase",
    tone === "danger" ? "text-danger" : "text-fg-muted",
  );

  // A long list (the champions immune to bans) is folded away until it is opened.
  if (collapsible) {
    return (
      <Accordion type="single" collapsible>
        <AccordionItem value="list" className="bg-transparent">
          <AccordionTrigger className={cn(labelClass, "text-caption min-h-10 px-3 font-bold")}>
            {label} · {list.length}
          </AccordionTrigger>
          <AccordionContent className="flex flex-wrap gap-2 px-3 pb-3">{avatars}</AccordionContent>
        </AccordionItem>
      </Accordion>
    );
  }
  return (
    <div className="flex flex-col gap-2">
      <span className={labelClass}>{label}</span>
      <div className="flex flex-wrap gap-2">{avatars}</div>
    </div>
  );
}

export default async function WarPage({
  params: route,
  searchParams,
}: PageProps<"/[alliance]/war">) {
  const { alliance: slug } = await route;
  const params = await searchParams;
  const data = await loadWarPage(toNumber(params.war), toNumber(params.bg));
  const shell = (children: React.ReactNode) => (
    <div className="page-container">
      <PageTitle help={<GuideHelp topic="war" />}>War plan</PageTitle>
      {children}
    </div>
  );

  if (data.kind === "error") {
    return shell(
      <Notice role="alert">The war plan is not available right now. Try again in a moment.</Notice>,
    );
  }
  if (data.kind === "no-alliance") {
    return shell(
      <Notice>
        The war plan belongs to an alliance. Enter one from{" "}
        <Link href="/dashboard" className="text-accent-ink underline">
          My alliances
        </Link>{" "}
        and make sure it has members.
      </Notice>,
    );
  }
  if (data.kind === "no-season") {
    if (!(await canPlanDefense())) {
      return shell(<Notice>No season yet. It starts by itself with the game calendar.</Notice>);
    }
    return shell(
      <Notice>
        No season yet. It starts by itself with the game calendar, see{" "}
        <Link data-back href={`/${slug}/season` as Route} className="text-accent-ink underline">
          War season
        </Link>
        .
      </Notice>,
    );
  }

  const {
    season,
    allianceName,
    allianceTag,
    wars,
    war,
    closed,
    matchmakingAt,
    next,
    moved,
    moving,
    battlegroup,
    memberId,
    nodes,
    cleanCounters,
    teams,
    assigned,
    members,
    onDefense,
    globals,
    tierSettings,
    champions,
    nodeEffects,
  } = data;
  const planner = await canPlanDefense();
  const videos = await getFightVideos();
  const canPlanSeason = planner && !season.closed;
  const canEdit = canPlanSeason && !closed;
  const quickFillGuideSeen = canEdit && (await hasSeen(QUICK_FILL_GUIDE));
  // With a result the war is over: there is nothing left to tell.
  const [planGroups, attack] = await Promise.all([
    war && canEdit && !war.result ? getPlanSummary("war-plan", war.id) : null,
    war ? getAttackCheck(war.id, battlegroup) : null,
  ]);
  // After the attack the answers stay to be read, when there are any.
  const joinedPlayers =
    attack?.players?.length &&
    (attack.running || attack.players.some((player) => player.joined !== null))
      ? attack.players
      : null;
  const now = new Date();
  const amPm = prefersAmPm((await headers()).get("accept-language"));
  const awaiting = canPlanSeason ? warAwaitingResult(wars, now) : undefined;
  // The calendar already opened the war that is on: there is no other one to open.
  const onNow =
    matchmakingAt !== undefined && wars[0]?.matchmakingAt?.getTime() === matchmakingAt.getTime();
  const nextLabel = warLabel(season, { number: next.byHand });
  const href = (query: { war?: number; bg?: number }) => ({
    pathname: `/${slug}/war` as Route,
    query: { war: query.war ?? war?.id, bg: query.bg ?? battlegroup },
  });
  const tier = war ? tierSettings.find((t) => t.tier === war.tier) : undefined;
  const globalIcon = globalIconUrl();
  const label = war ? warLabel(season, war) : "";

  return shell(
    <>
      <SectionTour tour="war" role={planner ? "officer" : "member"} />
      {/* Only a battlegroup asked for in the address is a choice worth keeping. */}
      {params.bg !== undefined && (
        <RememberBattlegroup value={rememberedValue(memberId, battlegroup)} />
      )}
      {war && attack?.running && attack.mine && (
        <AttackQuestion key={war.id} warId={war.id} label={label} {...attack.mine} />
      )}
      <WarPushNotice />
      {!planner && <Notice>Only officers can change the war plan.</Notice>}
      {war && closed && (
        <Notice>
          {label} is closed: it is shown for reference and cannot be changed
          {canPlanSeason ? " until you reopen it" : ""}.
        </Notice>
      )}
      {planner && <MovedNotice moved={moved} />}
      {awaiting && (
        <ResultPrompt key={awaiting.id} warId={awaiting.id} label={warLabel(season, awaiting)} />
      )}

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap items-center gap-2 max-md:basis-full">
          <p className="text-small text-fg-muted">{seasonLabel(season)}</p>
        </div>
        <div className="flex flex-wrap gap-2 md:ml-auto">
          {war && <WarSettings war={war} label={label} catalog={champions} canEdit={canEdit} />}
          {war && canPlanSeason && (closed || war.reopened) && war.id !== wars[0]?.id && (
            <ReopenWar key={war.id} warId={war.id} label={label} closed={closed} />
          )}
          <OpenWar
            seasonId={season.id}
            defaultTier={wars[0]?.tier ?? season.currentTier}
            nextLabel={nextLabel}
            {...(wars[0]
              ? { previous: { label: warLabel(season, wars[0]), result: wars[0].result } }
              : {})}
            moving={moving}
            canEdit={canPlanSeason && !onNow}
          />
        </div>
      </div>

      {wars.length > 0 && (
        <WarPicker
          title={seasonLabel(season)}
          planned={season.plannedWars}
          currentId={war?.id}
          wars={wars.map((w) => ({
            id: w.id,
            label: warLabel(season, w),
            tier: w.tier,
            opponent: opponentName(w.opponentTag, w.opponent),
            result: w.result,
            href: `/${slug}/war?war=${w.id}&bg=${battlegroup}`,
          }))}
        />
      )}

      {!war ? (
        <Notice>
          <NoWarYet
            season={season}
            automatic={next.automatic}
            amPm={amPm}
            openLabel={canPlanSeason && !onNow ? nextLabel : undefined}
          />
        </Notice>
      ) : (
        <>
          {/* Side by side on a desktop, so the map starts higher. */}
          <div className="flex flex-col gap-4 lg:flex-row lg:[&>section]:min-w-0 lg:[&>section]:flex-1">
            <section
              aria-label="Matchup"
              className="rounded-card border-line bg-surface flex flex-col gap-1.5 border p-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-caption text-fg-muted font-bold tracking-[0.1em] uppercase">
                  {label} · tier {war.tier}
                </span>
                <span
                  className={cn(
                    "text-small rounded-full border px-3 py-0.5 font-semibold",
                    war.result === "won" && "border-success text-success",
                    war.result === "lost" && "border-danger text-danger",
                    war.result === "drawn" && "border-fg-muted text-fg",
                    !war.result && "border-line text-fg-muted",
                  )}
                >
                  {war.result ? warResultLabels[war.result] : "No result yet"}
                </span>
              </div>
              <p className="heading text-[18px] leading-6 font-bold">
                {/* Tags only on a phone, tag and name from the tablet up. */}
                <span>{allianceTag ? `[${allianceTag}]` : allianceName}</span>
                {allianceTag && <span className="max-md:hidden"> {allianceName}</span>}
                {war.opponentTag || war.opponent ? (
                  <>
                    {" "}
                    <span className="text-fg-muted font-medium">VS</span>{" "}
                    <span>{war.opponentTag ? `[${war.opponentTag}]` : war.opponent}</span>
                    {war.opponentTag && war.opponent && (
                      <span className="max-md:hidden"> {war.opponent}</span>
                    )}
                  </>
                ) : (
                  <span className="text-fg-muted text-small ml-2 font-normal">no opponent set</span>
                )}
              </p>
              {war.id === wars[0]?.id && !war.result && !season.closed && (
                <AttackStatus
                  key={war.id}
                  warId={war.id}
                  startsAt={attackStartsAt(war)}
                  endsAt={war.attackEndsAt}
                  amPm={amPm}
                  canEdit={canEdit}
                />
              )}
            </section>

            <section
              aria-label="Bans"
              className="rounded-card border-line bg-surface flex flex-col gap-2 border p-3"
            >
              <BanAvatars
                label={`Bans · tier ${war.tier}`}
                tone="danger"
                // The fixed bans of the tier and the ones chosen for this war: all of them count.
                ids={[...new Set([...(tier?.fixedBanIds ?? []), ...war.bannedIds])]}
                champions={champions}
              />
              {(tier?.immuneIds.length ?? 0) > 0 && (
                <BanAvatars
                  label="Immune to bans"
                  tone="muted"
                  collapsible
                  ids={tier?.immuneIds ?? []}
                  champions={champions}
                />
              )}
            </section>

            {globals.attack && (
              <section
                aria-label="Attack global"
                className="border-accent-ink/40 bg-accent-soft rounded-card flex flex-col gap-1 border p-3"
              >
                <p className="text-small flex items-center gap-2 font-semibold">
                  <GlobalMark src={globalIcon} className="size-5" /> {globals.attack.name}
                  <span className="text-fg-muted font-normal">
                    · attack global ·{" "}
                    {globals.attack.championIds.length > 0
                      ? `${globals.attack.championIds.length} champions`
                      : `attackers with the tag ${globals.attack.tag}`}
                  </span>
                </p>
                {globals.attack.lines.map((line) => (
                  <p key={line} className="text-small text-fg-muted">
                    {line}
                  </p>
                ))}
              </section>
            )}
          </div>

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
                  <LinkPending>{assigned[bg - 1]}/50</LinkPending>
                </span>
              </Link>
            ))}
          </nav>

          <WarBoard
            // A fresh board per war and group, so no open panel carries over.
            key={`${war.id}-${battlegroup}`}
            warId={war.id}
            battlegroup={battlegroup}
            title={`${allianceName} · ${label} · BG${battlegroup}`}
            imageTitle={exportTitle({
              allianceName,
              opponent: opponentName(war.opponentTag, war.opponent),
              tier: war.tier,
              battlegroup,
            })}
            allianceName={allianceName}
            nodes={nodes}
            cleanCounters={cleanCounters}
            teams={teams}
            members={members}
            champions={champions}
            videos={videos}
            videoSeason={season.number}
            onDefense={onDefense}
            fixedBanIds={tier?.fixedBanIds ?? []}
            warBanIds={war.bannedIds}
            immuneIds={tier?.immuneIds ?? []}
            limit={season.attackersPerMember}
            canEdit={canEdit}
            quickFillGuideSeen={quickFillGuideSeen}
            quickFillGuideImageUrls={tutorialImageUrls(
              quickFillSteps.flatMap((step) => step.image ?? []),
            )}
            closed={closed}
            nodeEffects={nodeEffects}
            notifyAction={
              planGroups && (
                <NotifyPlan
                  kind="war-plan"
                  id={war.id}
                  label={label}
                  battlegroup={battlegroup}
                  groups={planGroups}
                />
              )
            }
            joinedAction={
              war &&
              joinedPlayers && (
                <JoinedPlayers
                  warId={war.id}
                  label={label}
                  battlegroup={battlegroup}
                  players={joinedPlayers}
                  running={attack?.running ?? false}
                />
              )
            }
            defenseGlobal={globals.defense}
            attackGlobal={globals.attack}
            globalIcon={globalIcon}
          />
        </>
      )}
    </>,
  );
}
