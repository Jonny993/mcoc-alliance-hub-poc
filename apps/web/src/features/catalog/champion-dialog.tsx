"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { championClassLabels, championInitials, classColor } from "@mcoc/ui/champion-card";
import {
  ChampionDetails,
  DetailsNote,
  DetailsFocus,
  DetailsHits,
  DetailsPills,
  DetailsRelics,
  DetailsRotation,
  DetailsStats,
  DetailsSynergies,
  DetailsTiles,
  DetailsSubheading,
  type DetailsSectionSpec,
} from "@mcoc/ui/champion-details";
import { ChampionPortrait } from "@mcoc/ui/champion-portrait";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@mcoc/ui/dialog";
import { StatTile } from "@mcoc/ui/stat-tile";

import { championSections } from "./groups";
import { ChampionRefs, KitAbilities, toTile } from "./kit-sections";
import type { ChampionDetail } from "./queries";

/** The attacks the hits are listed for, in the source's order. */
const HIT_LABELS = ["M1", "L1", "L2", "L3", "L4", "M2", "H"];

export interface Neighbour {
  name: string;
  href: string;
}

/**
 * Champion detail in a dialog driven by the URL (`?champion=<slug>`), so a champion can be
 * linked and the back button closes it. Previous / next follow the current filtered list.
 */
export function ChampionDialog({
  champion,
  portraitUrl,
  closeHref,
  previous,
  next,
  prestige,
}: {
  champion: ChampionDetail;
  /** Our own copy of the portrait; the source-site image is the fallback. */
  portraitUrl: string;
  closeHref: string;
  previous?: Neighbour | undefined;
  next?: Neighbour | undefined;
  /** The prestige block, once the app has one: shown as the first section, with its jump chip. */
  prestige?: React.ReactNode;
}) {
  const router = useRouter();
  const sections = championSections(champion.tags, champion.abilities);
  const cls = championClassLabels[champion.championClass];
  const facts = [
    cls,
    champion.maxRarity ? `up to ${champion.maxRarity}★` : undefined,
    ...sections.alignment,
    sections.size ? `Size ${sections.size}` : undefined,
  ].filter(Boolean);
  const hasUsage = Boolean(
    champion.usageMechanics || champion.usageAttacker || champion.usageDefender,
  );
  const hasDefences = sections.immunities.length + sections.resistances.length > 0;
  const bothDefences = sections.immunities.length > 0 && sections.resistances.length > 0;

  /** A tile for an effect: its icon and explanation when the source has them. */
  const tile = (key: string, name = key) => ({
    name,
    iconUrl: champion.effects[key]?.iconUrl,
    description: champion.effects[key]?.description,
  });

  const kit = champion.kit;
  const classOf = champion.championClass;
  const tags = [...sections.playstyle, ...sections.tags];

  const detailSections: DetailsSectionSpec[] = [
    { id: "prestige", title: "Prestige", content: prestige },
    {
      id: "stats",
      title: "Stats",
      content: champion.stats.length > 0 && (
        <div className="flex flex-col gap-4">
          <DetailsStats stats={champion.stats} championClass={classOf} />
          {(champion.focus.attack || champion.focus.defense) && (
            <div className="flex flex-col gap-1.5">
              <DetailsSubheading>Stat focus</DetailsSubheading>
              <DetailsFocus
                championClass={classOf}
                rows={[
                  ...(champion.focus.attack
                    ? [
                        {
                          label: "Attack",
                          value: champion.focus.attack,
                          iconUrl: champion.effects[`focus:${champion.focus.attack}`]?.iconUrl,
                          icon: champion.effects[`focus:${champion.focus.attack}`]?.icon,
                        },
                      ]
                    : []),
                  ...(champion.focus.defense
                    ? [
                        {
                          label: "Defense",
                          value: champion.focus.defense,
                          iconUrl: champion.effects[`focus:${champion.focus.defense}`]?.iconUrl,
                          icon: champion.effects[`focus:${champion.focus.defense}`]?.icon,
                        },
                      ]
                    : []),
                ]}
              />
            </div>
          )}
        </div>
      ),
    },
    {
      id: "abilities",
      title: "Abilities",
      content: kit
        ? kit.abilities.length + kit.blocks.length > 0 && (
            <KitAbilities tiles={kit.abilities} blocks={kit.blocks} championClass={classOf} />
          )
        : sections.abilities.length > 0 && (
            <DetailsTiles
              label="Abilities"
              championClass={classOf}
              items={sections.abilities.map((name) => tile(name))}
            />
          ),
    },
    {
      id: "immunities",
      title: "Immunities & resistances",
      chip: "Immunities",
      content: kit
        ? kit.immunities.length > 0 && (
            <DetailsTiles
              label="Immunities and resistances"
              championClass={classOf}
              items={kit.immunities.map((entry) => toTile(entry))}
            />
          )
        : hasDefences && (
            <div className="flex flex-col gap-2">
              {bothDefences && <DetailsSubheading>Immunities</DetailsSubheading>}
              <DetailsTiles
                label="Immunities"
                championClass={classOf}
                items={sections.immunities.map((name) => tile(`${name} Immunity`, name))}
              />
              {bothDefences && <DetailsSubheading>Resistances</DetailsSubheading>}
              <DetailsTiles
                label="Resistances"
                championClass={classOf}
                items={sections.resistances.map((name) => tile(`${name} Resistance`, name))}
              />
            </div>
          ),
    },
    {
      id: "reacts",
      title: "Reacts to",
      content: kit && kit.reacts.length > 0 && (
        <DetailsTiles
          label="Reacts to"
          championClass={classOf}
          items={kit.reacts.map((entry) => toTile(entry))}
        />
      ),
    },
    {
      id: "counters",
      title: "Counters these abilities",
      chip: "Counters",
      content: kit && kit.counterAbilities.length > 0 && (
        <DetailsTiles
          label="Counters these abilities"
          championClass={classOf}
          items={kit.counterAbilities.map((entry) => toTile(entry))}
        />
      ),
    },
    {
      id: "relics",
      title: "Recommended relics",
      chip: "Relics",
      content: champion.relics.length > 0 && (
        <DetailsRelics
          relics={champion.relics.map((relic, index) => ({
            name: relic.name,
            type: relic.relicType,
            striker: relic.striker,
            innate: relic.innate,
            abilities: relic.abilities,
            attributes: relic.attributes,
            picks: index === 0 ? relic.picks : [],
            imageUrl: relic.imageUrl,
          }))}
        />
      ),
    },
    {
      id: "matchups",
      title: "Strong matchups",
      chip: "Matchups",
      content: kit && kit.strongMatchups.length > 0 && (
        <ChampionRefs refs={kit.strongMatchups} label="Strong matchups" />
      ),
    },
    {
      id: "strong-counters",
      title: "Strong counters",
      content: kit && kit.strongCounters.length > 0 && (
        <ChampionRefs refs={kit.strongCounters} label="Strong counters" />
      ),
    },
    {
      id: "synergies",
      title: "Synergies",
      content: champion.synergies.length > 0 && <DetailsSynergies synergies={champion.synergies} />,
    },
    {
      id: "hits",
      title: "Basic hits",
      chip: "Hits",
      content: champion.hits && (
        <DetailsHits
          attacks={champion.hits.map((hits, index) => ({
            label: HIT_LABELS[index] ?? `${index + 1}`,
            hits,
          }))}
        />
      ),
    },
    {
      id: "tags",
      title: "Tags",
      content: tags.length > 0 && (
        <div className="flex flex-col gap-2">
          <DetailsPills label="Playstyle" items={sections.playstyle} tone="accent" />
          <DetailsPills label="Tags" items={sections.tags} tone="muted" />
        </div>
      ),
    },
    {
      // One section whatever the source: the rotation from mcoc.gg, else the wiki's notes.
      id: "play",
      title: "How to play",
      content: champion.howToPlay ? (
        <DetailsRotation blocks={champion.howToPlay} />
      ) : (
        hasUsage && (
          <div className="flex flex-col gap-3">
            <DetailsNote text={champion.usageMechanics} />
            <DetailsNote title="On attack" text={champion.usageAttacker} />
            <DetailsNote title="On defense" text={champion.usageDefender} />
          </div>
        )
      ),
    },
  ];

  return (
    <Dialog
      open
      onOpenChange={(open) => !open && router.push(closeHref as Route, { scroll: false })}
    >
      <DialogContent
        style={{ "--cls": classColor(champion.championClass) } as React.CSSProperties}
        onOpenAutoFocus={(event) => event.preventDefault()}
      >
        <ChampionDetails
          championClass={champion.championClass}
          title={<DialogTitle className="line-clamp-2 leading-6">{champion.name}</DialogTitle>}
          description={<DialogDescription>{facts.join(" · ")}</DialogDescription>}
          hero={
            <div
              className="rounded-card border-line relative flex min-h-36 flex-1 items-center justify-center overflow-hidden border md:aspect-square md:flex-none"
              style={{
                background:
                  "radial-gradient(circle at 50% 35%, color-mix(in srgb, var(--cls) 30%, var(--surface)) 0%, var(--bg) 75%)",
              }}
            >
              <span
                aria-hidden
                className="heading text-[64px] leading-none font-bold text-[var(--cls)] normal-case"
              >
                {championInitials(champion.name)}
              </span>
              <ChampionPortrait
                src={portraitUrl}
                fallbackSrc={champion.imageUrl}
                alt={`${champion.name} portrait`}
                className="absolute inset-0 size-full object-cover object-top md:object-contain md:object-center"
              />
            </div>
          }
          facts={
            <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
              {champion.maxRarity && (
                <StatTile label="Max rarity" value={`${champion.maxRarity}★`} />
              )}
              {champion.ascendable !== null && (
                <StatTile label="Ascension" value={champion.ascendable ? "Yes" : "No"} />
              )}
            </div>
          }
          sections={detailSections}
          footer={
            <>
              <nav
                aria-label="Other champions"
                className="border-line flex items-center justify-between gap-3 border-t px-2 py-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] md:px-3"
              >
                {previous ? (
                  <Link
                    href={previous.href as Route}
                    scroll={false}
                    replace
                    className="min-h-touch-target text-control text-fg hover:bg-surface-2 inline-flex min-w-0 items-center gap-1 rounded-md px-2"
                  >
                    <ChevronLeft aria-hidden className="size-4 shrink-0" />
                    <span className="truncate">{previous.name}</span>
                  </Link>
                ) : (
                  <span />
                )}
                {next && (
                  <Link
                    href={next.href as Route}
                    scroll={false}
                    replace
                    className="min-h-touch-target text-control text-fg hover:bg-surface-2 inline-flex min-w-0 items-center gap-1 rounded-md px-2"
                  >
                    <span className="truncate">{next.name}</span>
                    <ChevronRight aria-hidden className="size-4 shrink-0" />
                  </Link>
                )}
              </nav>
            </>
          }
        />
      </DialogContent>
    </Dialog>
  );
}
