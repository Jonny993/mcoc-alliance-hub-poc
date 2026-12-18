import type { WarBattlegroupPlan } from "@mcoc/db/schema";
import { cn } from "@mcoc/ui/lib/cn";
import { Check } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";

import { ChampionAvatar } from "./champion-avatar";
import { classicMap, sectionLabels, type MapSection } from "./map";
import { warHref } from "./params";
import type { ChampionRef } from "./queries";

interface MapProps {
  planId: number;
  bg: number;
  nodes: WarBattlegroupPlan["nodes"];
  champions: Map<string, ChampionRef>;
  selected?: number | undefined;
}

function MapNode({
  number,
  planId,
  bg,
  nodes,
  champions,
  selected,
}: MapProps & { number: number }) {
  const node = nodes[String(number)];
  const defender = node?.defender ? champions.get(node.defender) : undefined;
  const label = [
    `Node ${number}`,
    defender?.name ?? (node?.defender ? node.defender : "no defender"),
    node?.player ? `fought by ${node.player}` : undefined,
  ]
    .filter(Boolean)
    .join(", ");
  return (
    <Link
      href={warHref({ plan: planId, bg, node: number }) as Route}
      scroll={false}
      data-node={number}
      data-player={node?.player?.toLocaleLowerCase("en") ?? ""}
      aria-label={label}
      aria-current={selected === number ? "true" : undefined}
      className="group hover:bg-surface-2/70 aria-[current=true]:bg-accent-soft flex w-[clamp(34px,9vw,60px)] flex-col items-center gap-1 rounded-md py-1 transition-opacity"
    >
      <span className="relative">
        <ChampionAvatar champion={defender} size={52} className="size-[clamp(30px,8vw,52px)]!" />
        {node?.player && (
          <span className="rounded-pill bg-class-science text-bg ring-surface absolute -top-1 -left-1 inline-flex size-3 items-center justify-center ring-2 md:size-4">
            <Check aria-hidden className="size-2 md:size-2.5" strokeWidth={3.5} />
          </span>
        )}
      </span>
      <span
        data-node-number
        className="text-fg-muted text-[11px] leading-none font-semibold tabular-nums"
      >
        {number}
      </span>
    </Link>
  );
}

function Section({
  section,
  children,
  className,
}: {
  section: MapSection;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      aria-label={sectionLabels[section]}
      className={cn("rounded-card border-line bg-surface/60 border p-3 md:p-4", className)}
    >
      <h3 className="heading text-fg-muted mb-2 text-[11px] font-bold tracking-[0.12em] uppercase">
        {sectionLabels[section]}
      </h3>
      {children}
    </section>
  );
}

/** The classic map for one battlegroup, laid out like the reference app. */
export function WarMap(props: MapProps) {
  const node = (number: number) => <MapNode key={number} number={number} {...props} />;
  const stepRows = (top: readonly number[], bottom: readonly number[]) => (
    <div className="divide-line/70 grid grid-cols-9 divide-x">
      {top.map((topNode, index) => (
        <div key={topNode} className="flex flex-col items-center gap-1">
          {node(topNode)}
          {node(bottom[index]!)}
        </div>
      ))}
    </div>
  );

  return (
    <div data-war-map className="flex flex-col gap-3">
      <Section section="boss" className="border-danger/40">
        <div className="flex justify-center">{classicMap.boss.map(node)}</div>
      </Section>
      <Section section="diamonds">
        <div className="flex flex-col items-center gap-1">
          {classicMap.diamonds.map((row) => (
            <div key={row.join("-")} className="flex gap-[clamp(24px,8vw,72px)]">
              {row.map(node)}
            </div>
          ))}
        </div>
      </Section>
      <Section section="islands">
        <div className="flex flex-col gap-2">
          <div className="flex justify-center">
            <div className="bg-surface-2/50 flex gap-1 rounded-md px-1">
              {classicMap.islands.centre.map(node)}
            </div>
          </div>
          <div className="flex justify-between">
            <div className="bg-surface-2/50 flex gap-1 rounded-md px-1">
              {classicMap.islands.left.map(node)}
            </div>
            <div className="bg-surface-2/50 flex gap-1 rounded-md px-1">
              {classicMap.islands.right.map(node)}
            </div>
          </div>
        </div>
      </Section>
      <Section section="step2">{stepRows(classicMap.step2.top, classicMap.step2.bottom)}</Section>
      <Section section="step1">{stepRows(classicMap.step1.top, classicMap.step1.bottom)}</Section>
    </div>
  );
}
