import { PageTitle } from "@mcoc/ui/page-title";
import { cn } from "@mcoc/ui/lib/cn";
import type { Metadata } from "next";
import Link from "next/link";

import { BansPanel } from "@/features/defense/bans-panel";
import { DefenseBoard } from "@/features/defense/defense-board";
import { canPlanDefense } from "@/features/defense/permissions";
import { PlayersPanel } from "@/features/defense/players-panel";
import { loadDefensePage } from "@/features/defense/queries";
import { SavedDefenses } from "@/features/defense/saved-defenses";
import { WarActions } from "@/features/defense/war-bar";

export const metadata: Metadata = { title: "Defense" };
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

export default async function DefensePage({ searchParams }: PageProps<"/defense">) {
  const params = await searchParams;
  const data = await loadDefensePage(toNumber(params.war), toNumber(params.bg));
  const canEdit = canPlanDefense();
  const shell = (children: React.ReactNode) => (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-4">
      <PageTitle>Defense</PageTitle>
      {children}
    </div>
  );

  if (data.kind === "error") {
    return shell(
      <Notice alert>The defense is not available right now. Try again in a moment.</Notice>,
    );
  }
  if (data.kind === "no-alliance") {
    return shell(
      <Notice>
        The defense belongs to an alliance. Create the alliance and add its members in{" "}
        <Link href="/admin" className="text-accent-ink underline">
          Admin
        </Link>{" "}
        first.
      </Notice>,
    );
  }
  if (data.kind === "no-war") {
    return shell(
      <>
        <div className="flex flex-wrap gap-2">
          <WarActions selected={undefined} defaultTier={data.defaultTier} canEdit={canEdit} />
        </div>
        <Notice>
          {canEdit ? "No war yet. Open a war to plan its defense." : "No war has been opened yet."}
        </Notice>
      </>,
    );
  }

  const { wars, war, battlegroup, defaultTier, defenders, bans, members, champions, sources } =
    data;
  const label = (w: (typeof wars)[number]) => `${w.name ?? `War ${w.id}`} · tier ${w.tier}`;
  const here = defenders.filter((defender) => defender.battlegroup === battlegroup);
  const href = (query: { war?: number; bg?: number }) => ({
    pathname: "/defense",
    query: { war: query.war ?? war.id, bg: query.bg ?? battlegroup },
  });

  return shell(
    <>
      {!canEdit && (
        <Notice>
          The defense is read-only here until accounts arrive. Run the app locally to plan it.
        </Notice>
      )}

      <section aria-label="War" className="flex flex-wrap items-center gap-2">
        <nav
          aria-label="Wars"
          className="-mx-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0"
        >
          {wars.map((w) => (
            <Link
              key={w.id}
              href={href({ war: w.id })}
              aria-current={w.id === war.id ? "true" : undefined}
              className="border-line text-small hover:border-accent-ink aria-[current=true]:border-accent-ink aria-[current=true]:bg-accent-soft rounded-full border px-3 py-1.5 whitespace-nowrap"
            >
              {label(w)}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex gap-2">
          <WarActions
            selected={{ id: war.id, label: label(war) }}
            defaultTier={defaultTier}
            canEdit={canEdit}
          />
        </div>
      </section>

      <SavedDefenses
        warId={war.id}
        battlegroup={battlegroup}
        sources={sources}
        targetCounts={
          [1, 2, 3].map(
            (bg) => defenders.filter((defender) => defender.battlegroup === bg).length,
          ) as [number, number, number]
        }
        canEdit={canEdit}
      />

      <BansPanel warId={war.id} bans={bans} champions={champions} canEdit={canEdit} />

      <nav aria-label="Battlegroups" className="flex gap-2">
        {[1, 2, 3].map((bg) => {
          const placed = defenders.filter((defender) => defender.battlegroup === bg).length;
          return (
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
              <span className="text-small text-fg-muted tabular-nums">{placed}/50</span>
            </Link>
          );
        })}
      </nav>

      <DefenseBoard
        // A fresh board per war and group, so no open panel carries over.
        key={`${war.id}-${battlegroup}`}
        warId={war.id}
        battlegroup={battlegroup}
        title={`${label(war)} · BG${battlegroup} defense`}
        members={members}
        defenders={here}
        canEdit={canEdit}
      />

      <PlayersPanel members={members} defenders={here} />

      <footer className="text-caption text-fg-muted mt-auto pt-6">
        Champion portraits © Kabam and Marvel, as published by the Marvel Contest of Champions Wiki
        (CC BY-SA). Not affiliated with Kabam or Marvel.
      </footer>
    </>,
  );
}
