"use client";

import { championClassLabels, classColor } from "@mcoc/ui/champion-card";
import {
  ChampionDetails,
  DetailsSubheading,
  type DetailsSectionSpec,
} from "@mcoc/ui/champion-details";
import { Chip, ChipCount } from "@mcoc/ui/chip";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@mcoc/ui/dialog";
import { IconChip, RelicArt } from "@mcoc/ui/effect-icon";
import { focusTints } from "@mcoc/ui/lib/focus-tints";
import { EffectList, RelicGrowth, RelicRanks } from "@mcoc/ui/relic-details";
import { StatTile } from "@mcoc/ui/stat-tile";
import type { Route } from "next";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { CSSProperties } from "react";

import { ChampionRefs } from "@/features/catalog/kit-sections";
import { BackArrow, useCardScroll } from "@/features/shell/back-navigation";
import { DetailsNav, type Neighbour } from "@/features/shared/details-nav";
import { FilterPending } from "@/features/shared/filter-pending";

import { isStatcast, type RelicSummary } from "./filters";
import type { RelicDetail, RelicEffectView } from "./queries";
import {
  rarityLabel,
  readableEffect,
  releaseLabel,
  shortStat,
  sideValues,
  signatureBonus,
} from "./values";

/** The same relic with another second stat. */
export interface RelicVersion {
  sourceId: number;
  stat: string;
  icon: string | null;
  iconUrl: string | undefined;
  href: string;
}

/** "Storm: Gain a Rampage Buff" as its name and its text. */
function strikerParts(striker: string | null): { name: string; text: string } | null {
  if (!striker) return null;
  const at = striker.indexOf(": ");
  if (at < 0) return { name: striker, text: "" };
  const text = striker.slice(at + 2).trim();
  // On a Statcast the source only repeats the main stat, which has its own place (and is wrong on a few).
  return { name: striker.slice(0, at), text: /^primary attribute:/i.test(text) ? "" : text };
}

/**
 * Relic details in a dialog driven by the URL (`?relic=<id>`), in the layout of the champion
 * details, so a relic can be linked and the back button closes it.
 */
export function RelicDialog({
  relic,
  detail,
  imageUrl,
  strikerIconUrl,
  versions,
  closeHref,
  previous,
  next,
}: {
  relic: RelicSummary;
  detail: RelicDetail;
  imageUrl: string | null;
  strikerIconUrl: string;
  versions: readonly RelicVersion[];
  closeHref: string;
  previous?: Neighbour | undefined;
  next?: Neighbour | undefined;
}) {
  const router = useRouter();
  const cls = relic.championClass;
  const statcast = isStatcast(relic);
  const striker = strikerParts(detail.striker);

  const effect = ({ name, description, iconUrl, picked }: RelicEffectView) => ({
    name,
    iconUrl,
    description: description && <p>{readableEffect(description)}</p>,
    note: detail.pickers > 0 && picked > 0 ? `${picked} of ${detail.pickers} pick it` : undefined,
  });
  const stats = statcast
    ? detail.abilities.flatMap((ability, index) => {
        const values = sideValues(ability.description);
        return values.length === 0
          ? []
          : [
              {
                name: ability.name,
                role: index === 0 ? "Main stat" : "Second stat",
                icon: ability.icon ?? undefined,
                iconUrl: ability.iconUrl,
                values,
              },
            ];
      })
    : [];
  const topRank = detail.prestige.at(-1);
  const bonus = signatureBonus(detail.innate);
  const recommended = detail.bestFor.length + detail.alsoFor.length;

  const sections: DetailsSectionSpec[] = [
    {
      id: "values",
      title: "Stats",
      content: stats.length > 0 && (
        <div className="flex flex-col gap-4">
          <RelicGrowth stats={stats} signatureBonus={bonus} />
          {versions.length > 1 && (
            <nav aria-label="Second stat of this relic" className="flex flex-col gap-2">
              <DetailsSubheading>Same relic, other second stat</DetailsSubheading>
              <div className="flex flex-wrap gap-2">
                {versions.map((version) => (
                  <Chip asChild key={version.sourceId}>
                    <Link
                      href={version.href as Route}
                      replace
                      scroll={false}
                      aria-current={version.sourceId === relic.sourceId ? "true" : undefined}
                    >
                      <IconChip
                        url={version.iconUrl}
                        tint={version.icon ? focusTints[version.icon] : undefined}
                        className="-ml-1.5 size-6"
                      />
                      {shortStat(version.stat)}
                      <FilterPending selected />
                    </Link>
                  </Chip>
                ))}
              </div>
            </nav>
          )}
        </div>
      ),
    },
    {
      id: "striker",
      title: "Striker",
      content: striker && (
        <EffectList
          championClass={cls}
          effects={[
            {
              name: striker.name,
              iconUrl: strikerIconUrl,
              description: striker.text && <p>{striker.text}</p>,
            },
          ]}
        />
      ),
    },
    {
      id: "innate",
      title: "Innate ability",
      chip: "Innate",
      // The signature slider of the stats already tells the innate ability of a Statcast.
      content: detail.innate && !(bonus && stats.length > 0) && (
        <EffectList championClass={cls} effects={[effect(detail.innate)]} />
      ),
    },
    {
      id: "abilities",
      title: "Abilities, pick one",
      chip: "Abilities",
      content: stats.length === 0 && detail.abilities.length > 0 && (
        <EffectList championClass={cls} effects={detail.abilities.map(effect)} />
      ),
    },
    {
      id: "attributes",
      title: "Attributes, pick two",
      chip: "Attributes",
      content: detail.attributes.length > 0 && (
        <div className="flex flex-col gap-2">
          <EffectList championClass={cls} effects={detail.attributes.map(effect)} />
          {detail.otherAttributes.length > 0 && (
            <>
              <DetailsSubheading>Also picked, from other relics</DetailsSubheading>
              <ul className="flex flex-wrap gap-2">
                {detail.otherAttributes.map((attribute) => (
                  <li
                    key={attribute.name}
                    className="border-line bg-surface-2 rounded-pill text-control text-fg flex h-10 items-center gap-1.5 border pr-3.5 pl-2"
                  >
                    <IconChip url={attribute.iconUrl} championClass={cls} className="size-6" />
                    {attribute.name}
                    <ChipCount>{attribute.picked}</ChipCount>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      ),
    },
    {
      id: "prestige",
      title: "Prestige",
      content: detail.prestige.some((entry) => entry.value !== null) && (
        <RelicRanks ranks={detail.prestige} championClass={cls} />
      ),
    },
    {
      id: "champions",
      title: "Recommended for",
      chip: "Champions",
      content: recommended > 0 && (
        <div className="flex flex-col gap-2">
          {detail.bestFor.length > 0 && (
            <>
              <DetailsSubheading>First choice ({detail.bestFor.length})</DetailsSubheading>
              <ChampionRefs refs={detail.bestFor} label="First choice for" fromOtherPage />
            </>
          )}
          {detail.alsoFor.length > 0 && (
            <>
              <DetailsSubheading>Alternative ({detail.alsoFor.length})</DetailsSubheading>
              <ChampionRefs refs={detail.alsoFor} label="Alternative for" fromOtherPage />
            </>
          )}
        </div>
      ),
    },
  ];

  const facts = [
    cls ? championClassLabels[cls] : "All classes",
    relic.relicType,
    relic.releaseDate ? releaseLabel(relic.releaseDate) : undefined,
  ].filter(Boolean);

  const scrollKey = `relic:${relic.sourceId}`;
  const initialScroll = useCardScroll(scrollKey);

  return (
    <Dialog
      open
      onOpenChange={(open) => !open && router.push(closeHref as Route, { scroll: false })}
    >
      <DialogContent
        style={{ "--cls": classColor(cls) } as CSSProperties}
        onOpenAutoFocus={(event) => event.preventDefault()}
      >
        <ChampionDetails
          back={<BackArrow className="-ml-1.5" />}
          scrollKey={scrollKey}
          initialScroll={initialScroll}
          championClass={cls}
          title={<DialogTitle className="line-clamp-2 leading-6">{relic.name}</DialogTitle>}
          description={<DialogDescription>{facts.join(" · ")}</DialogDescription>}
          hero={
            <div
              className="rounded-card border-line relative flex min-h-36 flex-1 items-center justify-center overflow-hidden border border-b-2 border-b-[var(--cls)] md:aspect-square md:flex-none"
              style={{
                background:
                  "linear-gradient(180deg, color-mix(in srgb, var(--cls) 26%, var(--surface)) 0%, var(--surface) 100%)",
              }}
            >
              <RelicArt
                key={imageUrl}
                url={imageUrl}
                className="size-32 rounded-none border-0 bg-none! md:size-[82%]"
              />
            </div>
          }
          facts={
            <div className="grid grid-cols-1 gap-2">
              <StatTile
                label="Top prestige"
                value={
                  relic.topPrestige === null ? "Unknown" : relic.topPrestige.toLocaleString("en-US")
                }
                hint={topRank && `${topRank.stars}★ R${topRank.rank} · Sig 200`}
              />
              <StatTile label="Rarities" value={rarityLabel(relic.rarities)} />
            </div>
          }
          sections={sections}
          footer={<DetailsNav label="Other relics" previous={previous} next={next} />}
        />
      </DialogContent>
    </Dialog>
  );
}
