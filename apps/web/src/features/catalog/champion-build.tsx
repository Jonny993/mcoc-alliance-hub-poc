"use client";

import type { ChampionClass } from "@mcoc/db/schema";
import { classColor } from "@mcoc/ui/champion-card";
import type { CSSProperties } from "react";
import { DetailsFocus, DetailsRelics, DetailsSubheading } from "@mcoc/ui/champion-details";

import type { ChampionBuild } from "./queries";

/** Attack and defense stat focus, with the icons and colours of the details. Null without a focus. */
export function BuildFocus({
  championClass,
  focus,
  effects,
}: {
  championClass: ChampionClass;
  focus: ChampionBuild["focus"];
  effects: ChampionBuild["effects"];
}) {
  const row = (label: string, value: string | null) =>
    value
      ? [
          {
            label,
            value,
            iconUrl: effects[`focus:${value}`]?.iconUrl,
            icon: effects[`focus:${value}`]?.icon,
          },
        ]
      : [];
  const rows = [...row("Attack", focus.attack), ...row("Defense", focus.defense)];
  if (rows.length === 0) return null;
  return (
    <div className="flex flex-col gap-1.5">
      <DetailsSubheading>Stat focus</DetailsSubheading>
      <DetailsFocus championClass={championClass} rows={rows} />
    </div>
  );
}

/**
 * The recommended relics, as in the champion details. Null without relics. The backdrop and the
 * Battlecast icons take the champion's class colour, so the class is needed wherever they are shown.
 */
export function BuildRelics({
  championClass,
  relics,
}: {
  championClass: ChampionClass;
  relics: ChampionBuild["relics"];
}) {
  if (relics.length === 0) return null;
  return (
    <div style={{ "--cls": classColor(championClass) } as CSSProperties}>
      <DetailsRelics
        relics={relics.map((relic) => ({
          name: relic.name,
          type: relic.relicType,
          striker: relic.striker,
          innate: relic.innate,
          abilities: relic.abilities,
          attributes: relic.attributes,
          picks: relic.picks,
          imageUrl: relic.imageUrl,
        }))}
      />
    </div>
  );
}
