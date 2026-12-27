"use client";

import type { Route } from "next";
import Link from "next/link";
import { useState } from "react";

import type { ChampionClass } from "@mcoc/db/schema";
import { ChampionAvatar } from "@mcoc/ui/champion-avatar";
import {
  DetailsKitBlocks,
  DetailsTiles,
  DetailsToggle,
  type DetailsTileSpec,
} from "@mcoc/ui/champion-details";

import type { ChampionRefView, KitTileView } from "./queries";

const TYPE_LABELS: Record<number, string> = { 1: "Active", 2: "Passive", 3: "Active & passive" };

/** A kit tile as the tiles component takes it. */
export function toTile(tile: KitTileView, withType = false): DetailsTileSpec {
  return {
    name: tile.name,
    iconUrl: tile.iconUrl,
    description: tile.glossary,
    sources: tile.sources,
    badge: withType && tile.type ? TYPE_LABELS[tile.type] : undefined,
    synergy: tile.synergy,
  };
}

/**
 * The abilities as mcoc.gg shows them: tiles that open to the game's explanation and the kit text
 * they come from (Summary), or the whole kit text block by block (Detail).
 */
export function KitAbilities({
  tiles,
  blocks,
  championClass,
}: {
  tiles: readonly KitTileView[];
  blocks: readonly { title: string; content: string[] }[];
  championClass: ChampionClass;
}) {
  const [view, setView] = useState("summary");
  return (
    <div className="flex flex-col gap-3">
      {blocks.length > 0 && (
        <DetailsToggle
          value={view}
          onChange={setView}
          options={[
            { id: "summary", label: "Summary" },
            { id: "detail", label: "Detail" },
          ]}
        />
      )}
      {view === "detail" && blocks.length > 0 ? (
        <DetailsKitBlocks blocks={blocks} />
      ) : (
        <DetailsTiles
          label="Abilities"
          championClass={championClass}
          items={tiles.map((tile) => toTile(tile, true))}
        />
      )}
    </div>
  );
}

/** Champions as small portrait links to their own details. */
export function ChampionRefs({
  refs,
  label,
  fromOtherPage = false,
}: {
  refs: readonly ChampionRefView[];
  label: string;
  /** The list is not in the champions page: the link goes there, and back returns here. */
  fromOtherPage?: boolean;
}) {
  if (refs.length === 0) return null;
  return (
    <ul
      aria-label={label}
      className="grid grid-cols-[repeat(2,minmax(0,1fr))] gap-2 sm:grid-cols-[repeat(3,minmax(0,1fr))] md:grid-cols-[repeat(auto-fill,minmax(180px,1fr))]"
    >
      {refs.map((ref) => (
        <li key={ref.slug}>
          <Link
            data-back={fromOtherPage || undefined}
            href={
              `${fromOtherPage ? "/commons/champions" : ""}?champion=${encodeURIComponent(ref.slug)}` as Route
            }
            replace={!fromOtherPage}
            scroll={false}
            prefetch={fromOtherPage ? false : null}
            className="rounded-card border-line bg-surface-2 hover:border-accent-ink min-h-touch-target flex items-center gap-2.5 border px-2.5 py-1.5"
          >
            <ChampionAvatar
              name={ref.name}
              championClass={ref.championClass}
              portraitUrl={ref.portraitUrl}
              imageUrl={ref.imageUrl}
            />
            {/* One line on a phone, so every row is as high as the next: the portrait tells who it is. */}
            <span className="text-control text-fg min-w-0 flex-1 leading-5 max-md:truncate">
              {ref.name}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
