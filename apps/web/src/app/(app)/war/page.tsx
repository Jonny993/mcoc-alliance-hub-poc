import { Button } from "@mcoc/ui/button";
import { PageTitle } from "@mcoc/ui/page-title";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import type { Metadata, Route } from "next";
import Link from "next/link";

import { createPlan } from "@/features/war/actions";
import { BansBar } from "@/features/war/bans-bar";
import { MyFights } from "@/features/war/my-fights";
import { NodeSheet } from "@/features/war/node-sheet";
import { parseWarParams, warHref } from "@/features/war/params";
import { canEditPlans } from "@/features/war/permissions";
import { PlanPicker } from "@/features/war/plan-picker";
import { PlayersPanel } from "@/features/war/players-panel";
import {
  getPlan,
  listChampionRefs,
  listPlans,
  type ChampionRef,
  type LoadedPlan,
  type PlanListItem,
} from "@/features/war/queries";
import { summarizeBattlegroup } from "@/features/war/summary";
import { TacticRow } from "@/features/war/tactic-row";
import { WarMap } from "@/features/war/war-map";

export const metadata: Metadata = { title: "War plan" };

function NewPlanButton({ label = "New plan" }: { label?: string }) {
  return (
    <form action={createPlan}>
      <Button type="submit" size="sm">
        <Plus aria-hidden /> {label}
      </Button>
    </form>
  );
}

export default async function WarPage({ searchParams }: PageProps<"/war">) {
  const params = parseWarParams(await searchParams);
  const canEdit = canEditPlans();

  let plans: PlanListItem[] = [];
  let plan: LoadedPlan | null = null;
  let champions: ChampionRef[] = [];
  try {
    [plans, champions] = await Promise.all([listPlans(), listChampionRefs()]);
    const current = plans.find((item) => item.id === params.plan) ?? plans.at(-1);
    plan = current ? await getPlan(current.id) : null;
  } catch (error) {
    console.error("War plan unavailable", error);
    return (
      <div className="mx-auto flex w-full max-w-[1400px] flex-col gap-4">
        <PageTitle>War plan</PageTitle>
        <p
          role="alert"
          className="rounded-card border-line bg-surface text-body text-fg border p-4"
        >
          The war plan is not available right now. Try again in a moment.
        </p>
      </div>
    );
  }

  if (!plan) {
    return (
      <div className="mx-auto flex w-full max-w-[1400px] flex-col gap-4">
        <PageTitle>War plan</PageTitle>
        <section className="rounded-card border-line bg-surface flex flex-col items-start gap-3 border p-5">
          <h2 className="heading text-fg text-[17px] font-bold">No war plan yet</h2>
          <p className="text-body text-fg-muted">
            A plan holds the bans, the defenders on the map and who fights each node, for the three
            battlegroups.
          </p>
          {canEdit ? (
            <NewPlanButton label="Create the first plan" />
          ) : (
            <p className="text-small text-fg-muted">
              Plans are read-only here until accounts arrive.
            </p>
          )}
        </section>
      </div>
    );
  }

  const bg = params.bg;
  const battlegroup = plan.data.battlegroups[bg - 1] ?? { nodes: {} };
  const summaries = plan.data.battlegroups.map(summarizeBattlegroup);
  const summary = summaries[bg - 1]!;
  const bySlug = new Map(champions.map((champion) => [champion.slug, champion]));
  const index = plans.findIndex((item) => item.id === plan.id);
  const previous = plans[index - 1];
  const next = plans[index + 1];
  const allPlayers = [
    ...new Set(summaries.flatMap((item) => item.players.map((player) => player.name))),
  ].sort();

  return (
    <div className="mx-auto flex w-full max-w-[1400px] flex-col gap-4">
      <PageTitle>War plan</PageTitle>

      <div className="border-line flex flex-wrap items-center justify-between gap-3 border-b pb-4">
        <div className="rounded-card border-line bg-surface flex items-center border">
          {previous ? (
            <Link
              href={warHref({ plan: previous.id, bg }) as Route}
              aria-label={`Previous plan: ${previous.name}`}
              className="text-fg hover:text-accent-ink inline-flex size-10 items-center justify-center"
            >
              <ChevronLeft aria-hidden className="size-4" />
            </Link>
          ) : (
            <span
              aria-hidden
              className="text-fg-muted/40 inline-flex size-10 items-center justify-center"
            >
              <ChevronLeft className="size-4" />
            </span>
          )}
          <span className="border-line border-x">
            <PlanPicker plans={plans} current={plan.id} bg={bg} />
          </span>
          {next ? (
            <Link
              href={warHref({ plan: next.id, bg }) as Route}
              aria-label={`Next plan: ${next.name}`}
              className="text-fg hover:text-accent-ink inline-flex size-10 items-center justify-center"
            >
              <ChevronRight aria-hidden className="size-4" />
            </Link>
          ) : (
            <span
              aria-hidden
              className="text-fg-muted/40 inline-flex size-10 items-center justify-center"
            >
              <ChevronRight className="size-4" />
            </span>
          )}
        </div>
        <div className="flex items-center gap-3">
          <span className="text-caption text-fg-muted">
            Map: <span className="text-fg font-semibold">Classic</span>
          </span>
          {canEdit && <NewPlanButton />}
        </div>
      </div>

      <nav aria-label="Battlegroups" className="flex gap-2">
        {summaries.map((item, i) => {
          const number = i + 1;
          const active = number === bg;
          return (
            <Link
              key={number}
              href={warHref({ plan: plan.id, bg: number }) as Route}
              aria-current={active ? "page" : undefined}
              className="rounded-card border-line bg-surface hover:border-accent-ink aria-[current=page]:border-accent-ink aria-[current=page]:bg-accent-soft flex min-w-[112px] flex-col gap-2 border px-3.5 pt-2.5 pb-2"
            >
              <span className="flex items-baseline justify-between gap-3">
                <span className="heading text-fg text-[17px] font-bold">BG{number}</span>
                <span className="text-caption text-fg-muted tabular-nums">{item.defenders}/50</span>
              </span>
              <span aria-hidden className="rounded-pill bg-surface-2 h-1 overflow-hidden">
                <span
                  className="rounded-pill bg-accent block h-full"
                  style={{ width: `${(item.defenders / 50) * 100}%` }}
                />
              </span>
            </Link>
          );
        })}
      </nav>

      <TacticRow
        key={`tactic-${plan.id}`}
        planId={plan.id}
        tactic={plan.data.tactic}
        canEdit={canEdit}
      />
      <BansBar
        planId={plan.id}
        planName={plan.name}
        bans={plan.data.bans}
        champions={champions}
        canEdit={canEdit}
      />
      <MyFights planId={plan.id} bg={bg} players={summary.players} champions={bySlug} />

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <WarMap
          planId={plan.id}
          bg={bg}
          nodes={battlegroup.nodes}
          champions={bySlug}
          selected={params.node}
        />
        <PlayersPanel summary={summary} champions={bySlug} />
      </div>

      {params.node && (
        <NodeSheet
          key={`${plan.id}-${bg}-${params.node}-${plan.updatedAt.getTime()}`}
          planId={plan.id}
          bg={bg}
          node={params.node}
          plan={battlegroup.nodes[String(params.node)]}
          champions={champions}
          players={allPlayers}
          closeHref={warHref({ plan: plan.id, bg })}
          canEdit={canEdit}
        />
      )}
    </div>
  );
}
