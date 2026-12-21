import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@mcoc/ui/accordion";
import { BanChip } from "@mcoc/ui/ban-chip";
import { ChampionAvatar } from "@mcoc/ui/champion-avatar";
import { GlobalMark } from "@mcoc/ui/global-mark";
import { cn } from "@mcoc/ui/lib/cn";
import { PageTitle } from "@mcoc/ui/page-title";
import type { Metadata } from "next";
import Link from "next/link";

import { LinkPending } from "@/features/shared/link-pending";

import { canPlanDefense } from "@/features/defense/permissions";
import { seasonLabel } from "@/features/defense/types";
import { loadWarPage } from "@/features/war/queries";
import { warLabel, type ChampionLite } from "@/features/war/types";
import { OpenWar, WarSettings } from "@/features/war/war-forms";
import { WarBoard } from "@/features/war/war-board";
import { globalIconUrl } from "@/lib/assets";

export const metadata: Metadata = { title: "War plan" };
export const dynamic = "force-dynamic";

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

const toNumber = (value: string | string[] | undefined) => {
  const parsed = Number(Array.isArray(value) ? value[0] : value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : undefined;
};

function BanRow({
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
  // Two columns on a phone so a long list does not fill the screen; wrapping chips from tablet up.
  const chipsClass = "grid grid-cols-2 gap-2 md:flex md:flex-wrap";
  const chips =
    list.length === 0 ? (
      <span className="text-small text-fg-muted">none</span>
    ) : (
      list.map((champion) =>
        tone === "danger" ? (
          <BanChip
            key={champion.id}
            championClass={champion.championClass}
            className="max-md:min-w-0 max-md:gap-1.5 max-md:px-2.5 max-md:[&>[aria-label=Banned]]:hidden"
          >
            <ChampionAvatar {...champion} className="size-5 shrink-0 border" />
            <span className="truncate">{champion.name}</span>
          </BanChip>
        ) : (
          <span
            key={champion.id}
            className="border-line bg-surface-2 text-small flex min-w-0 items-center gap-1.5 rounded-full border px-2.5 py-1"
          >
            <ChampionAvatar {...champion} className="size-5 shrink-0 border" />
            <span className="truncate">{champion.name}</span>
          </span>
        ),
      )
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
          <AccordionContent className={cn(chipsClass, "px-3 pb-3")}>{chips}</AccordionContent>
        </AccordionItem>
      </Accordion>
    );
  }
  return (
    <div className="flex flex-col gap-2 md:flex-row md:flex-wrap md:items-center">
      {/* On a phone the label has its own row and the chips follow in two columns. */}
      <span className={labelClass}>{label}</span>
      {list.length === 0 ? chips : <div className={cn(chipsClass, "md:contents")}>{chips}</div>}
    </div>
  );
}

export default async function WarPage({ searchParams }: PageProps<"/war">) {
  const params = await searchParams;
  const data = await loadWarPage(toNumber(params.war), toNumber(params.bg));
  const shell = (children: React.ReactNode) => (
    <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-4">
      <PageTitle>War plan</PageTitle>
      {children}
    </div>
  );

  if (data.kind === "error") {
    return shell(
      <Notice alert>The war plan is not available right now. Try again in a moment.</Notice>,
    );
  }
  if (data.kind === "no-alliance") {
    return shell(
      <Notice>
        The war plan belongs to an alliance. Create the alliance and add its members in{" "}
        <Link href="/admin" className="text-accent-ink underline">
          Admin
        </Link>{" "}
        first.
      </Notice>,
    );
  }
  if (data.kind === "no-season") {
    return shell(
      <Notice>
        No season has been started yet. Start one in{" "}
        <Link href="/admin/season" className="text-accent-ink underline">
          Admin · War season
        </Link>{" "}
        to open its wars.
      </Notice>,
    );
  }

  const {
    season,
    allianceName,
    wars,
    war,
    battlegroup,
    nodes,
    assigned,
    members,
    onDefense,
    globals,
    tierSettings,
    champions,
    nodeEffects,
  } = data;
  const canEdit = canPlanDefense() && !season.closed;
  const nextNumber = (wars[0]?.number ?? 0) + 1;
  const nextLabel = warLabel(season, { number: nextNumber });
  const href = (query: { war?: number; bg?: number }) => ({
    pathname: "/war",
    query: { war: query.war ?? war?.id, bg: query.bg ?? battlegroup },
  });
  const tier = war ? tierSettings.find((t) => t.tier === war.tier) : undefined;
  const globalIcon = globalIconUrl();
  const label = war ? warLabel(season, war) : "";

  return shell(
    <>
      {!canPlanDefense() && (
        <Notice>
          The war plan is read-only here until accounts arrive. Run the app locally to plan it.
        </Notice>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <p className="text-small text-fg-muted max-md:basis-full">{seasonLabel(season)}</p>
        <div className="flex flex-wrap gap-2 md:ml-auto">
          {war && <WarSettings war={war} label={label} catalog={champions} canEdit={canEdit} />}
          <OpenWar
            seasonId={season.id}
            defaultTier={wars[0]?.tier ?? season.currentTier}
            nextLabel={nextLabel}
            canEdit={canEdit}
          />
        </div>
      </div>

      {wars.length > 0 && (
        <nav
          aria-label="Wars"
          className="-mx-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0"
        >
          {[...wars].reverse().map((w) => (
            <Link
              key={w.id}
              href={href({ war: w.id })}
              aria-current={w.id === war?.id ? "true" : undefined}
              className="border-line text-small hover:border-accent-ink aria-[current=true]:border-accent-ink aria-[current=true]:bg-accent-soft rounded-full border px-3 py-1.5 whitespace-nowrap"
            >
              {warLabel(season, w, true, w.opponent)} · T{w.tier}
              <LinkPending />
            </Link>
          ))}
        </nav>
      )}

      {!war ? (
        <Notice>
          No war has been opened in this season yet.
          {canEdit ? ` Open ${nextLabel} to start planning the attack.` : ""}
        </Notice>
      ) : (
        <>
          <section
            aria-label="Bans"
            className="rounded-card border-line bg-surface flex flex-col gap-2 border p-3"
          >
            <p className="text-small text-fg-muted">
              {label} · Tier {war.tier}
              {war.opponent && (
                <>
                  {" "}
                  · against <span className="text-fg font-semibold">{war.opponent}</span>
                </>
              )}
            </p>
            <BanRow
              label={`Fixed bans · tier ${war.tier}`}
              tone="danger"
              ids={tier?.fixedBanIds ?? []}
              champions={champions}
            />
            <BanRow
              label="Banned this war"
              tone="danger"
              ids={war.bannedIds}
              champions={champions}
            />
            {(tier?.immuneIds.length ?? 0) > 0 && (
              <BanRow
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

          <nav aria-label="Battlegroups" className="flex gap-2">
            {[1, 2, 3].map((bg) => (
              <Link
                key={bg}
                href={href({ bg })}
                aria-current={bg === battlegroup ? "true" : undefined}
                className={cn(
                  "border-line rounded-card hover:border-accent-ink flex min-w-24 flex-1 items-center justify-between gap-3 border px-4 py-2 md:flex-none",
                  "aria-[current=true]:border-accent-ink aria-[current=true]:bg-accent-soft",
                )}
              >
                <span className="heading font-bold">BG{bg}</span>
                <span className="text-small text-fg-muted flex items-center gap-1.5 tabular-nums">
                  <LinkPending />
                  {assigned[bg - 1]}/50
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
            allianceName={allianceName}
            nodes={nodes}
            members={members}
            champions={champions}
            onDefense={onDefense}
            fixedBanIds={tier?.fixedBanIds ?? []}
            warBanIds={war.bannedIds}
            immuneIds={tier?.immuneIds ?? []}
            limit={season.attackersPerMember}
            canEdit={canEdit}
            nodeEffects={nodeEffects}
            defenseGlobal={globals.defense}
            attackGlobal={globals.attack}
            globalIcon={globalIcon}
          />
        </>
      )}

      <footer className="text-caption text-fg-muted mt-auto pt-6">
        Champion portraits © Kabam and Marvel, as published by the Marvel Contest of Champions Wiki
        (CC BY-SA). Not affiliated with Kabam or Marvel.
      </footer>
    </>,
  );
}
