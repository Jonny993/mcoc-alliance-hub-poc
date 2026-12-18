"use client";

import { championClassLabels } from "@mcoc/ui/champion-card";
import { Search } from "lucide-react";
import { useId, useMemo, useState } from "react";

import { searchChampions } from "./search";
import type { ChampionOption } from "./types";

/** Search box with a short result list; picking a result calls `onPick`. */
export function ChampionPicker({
  champions,
  onPick,
  disabled = false,
}: {
  champions: readonly ChampionOption[];
  onPick: (champion: ChampionOption) => void;
  disabled?: boolean;
}) {
  const [query, setQuery] = useState("");
  const listId = useId();
  const results = useMemo(() => searchChampions(champions, query), [champions, query]);

  return (
    <div className="flex flex-col gap-2">
      <div className="relative">
        <Search
          aria-hidden
          className="text-fg-muted pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
        />
        <input
          type="search"
          role="combobox"
          aria-expanded={results.length > 0}
          aria-controls={listId}
          aria-label="Search champion"
          placeholder="Search champion"
          autoComplete="off"
          autoFocus
          disabled={disabled}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="border-line bg-bg text-small text-fg focus:border-accent-ink h-10 w-full min-w-0 rounded-md border pr-3 pl-9 outline-none disabled:opacity-45"
        />
      </div>
      <ul id={listId} role="listbox" aria-label="Matching champions" className="flex flex-col">
        {results.map((champion) => (
          <li key={champion.id} role="presentation">
            <button
              type="button"
              role="option"
              aria-selected={false}
              onClick={() => onPick(champion)}
              className="hover:bg-surface-2 focus-visible:bg-surface-2 text-small text-fg flex h-11 w-full cursor-pointer items-center gap-3 rounded-md px-2 text-left"
            >
              <span
                aria-hidden
                className="size-[9px] shrink-0 rounded-[2px]"
                style={{ background: `var(--class-${champion.championClass})` }}
              />
              <span className="min-w-0 flex-1 truncate">{champion.name}</span>
              <span className="text-caption text-fg-muted">
                {championClassLabels[champion.championClass]}
              </span>
            </button>
          </li>
        ))}
        {query.trim() !== "" && results.length === 0 && (
          <li className="text-small text-fg-muted px-2 py-2">No champion matches “{query}”.</li>
        )}
      </ul>
    </div>
  );
}
