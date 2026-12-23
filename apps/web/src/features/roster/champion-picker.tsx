"use client";

import { championClassLabels } from "@mcoc/ui/champion-card";
import { ChampionSearch } from "@mcoc/ui/champion-search";
import { useMemo, useState } from "react";

import { searchChampions } from "./search";
import type { ChampionOption } from "./types";

/** Search in the whole catalog; picking a result calls `onPick`. */
export function ChampionPicker({
  champions,
  onPick,
}: {
  champions: readonly ChampionOption[];
  onPick: (champion: ChampionOption) => void;
}) {
  const [query, setQuery] = useState("");
  const results = useMemo(() => searchChampions(champions, query), [champions, query]);
  return (
    <ChampionSearch
      label="Search champion"
      placeholder="Search champion"
      listLabel="Matching champions"
      autoFocus
      query={query}
      onQueryChange={setQuery}
      results={results}
      resultKey={(champion) => champion.id}
      row={(champion) => ({ champion, detail: championClassLabels[champion.championClass] })}
      onPick={onPick}
      empty={`No champion matches “${query}”.`}
    />
  );
}
