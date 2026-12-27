"use client";

import type { ChampionClass } from "@mcoc/db/schema";
import { DetailsSubheading } from "@mcoc/ui/champion-details";
import { useEffect, useEffectEvent, useState } from "react";

import { loadChampionBuild } from "@/features/catalog/actions";
import { BuildFocus, BuildRelics } from "@/features/catalog/champion-build";
import type { ChampionBuild } from "@/features/catalog/queries";

/** One read per champion while the page is open: editing several in a row costs nothing. */
const builds = new Map<number, Promise<ChampionBuild>>();

function readBuild(championId: number): Promise<ChampionBuild> {
  let build = builds.get(championId);
  if (!build) {
    build = loadChampionBuild(championId);
    builds.set(championId, build);
    // A failed read is tried again the next time.
    build.catch(() => builds.delete(championId));
  }
  return build;
}

/**
 * Stat focus (7★ only: lower rarities have none) and recommended relics of a champion, as in its
 * details. Advice to remind the player: nothing here is a field and nothing is saved.
 */
export function ChampionBuildTips({
  championId,
  championClass,
  stars,
  onReady,
}: {
  championId: number;
  championClass: ChampionClass;
  stars: number;
  /** The tips have taken their room. */
  onReady?: (() => void) | undefined;
}) {
  const [loaded, setLoaded] = useState<{ id: number; build: ChampionBuild | null }>();
  useEffect(() => {
    let current = true;
    readBuild(championId).then(
      (build) => current && setLoaded({ id: championId, build }),
      () => current && setLoaded({ id: championId, build: null }),
    );
    return () => {
      current = false;
    };
  }, [championId]);

  const build = loaded?.id === championId ? loaded.build : undefined;
  const ready = build !== undefined;
  const announce = useEffectEvent(() => onReady?.());
  useEffect(() => {
    if (ready) announce();
  }, [ready]);
  // The room is kept while reading, so nothing jumps; it is given back if there is nothing to show.
  if (build === undefined) {
    return <div aria-hidden className="bg-surface-2 h-28 animate-pulse rounded-md" />;
  }
  const showFocus = stars === 7 && Boolean(build?.focus.attack ?? build?.focus.defense);
  const showRelics = (build?.relics.length ?? 0) > 0;
  if (!build || (!showFocus && !showRelics)) return null;
  return (
    <section aria-label="Tips" className="flex flex-col gap-4">
      <p className="text-small text-fg-muted -mb-2.5">
        Tips for this champion. Nothing here is saved.
      </p>
      {showFocus && (
        <BuildFocus championClass={championClass} focus={build.focus} effects={build.effects} />
      )}
      {showRelics && (
        <div className="flex flex-col gap-1.5">
          <DetailsSubheading>Recommended relics</DetailsSubheading>
          <BuildRelics championClass={championClass} relics={build.relics} linked />
        </div>
      )}
    </section>
  );
}
