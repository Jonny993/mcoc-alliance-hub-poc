"use client";

import { championClassLabels } from "@mcoc/ui/champion-card";
import { ClassIcon } from "@mcoc/ui/class-icon";
import { SearchField } from "@mcoc/ui/input";
import { useId, useMemo, useState } from "react";

import { useResultKeys } from "@mcoc/ui/lib/use-result-keys";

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

  const keys = useResultKeys(results, onPick, listId);

  return (
    <div className="flex flex-col gap-2">
      <SearchField
        {...keys.fieldProps}
        onKeyDown={keys.onKeyDown}
        aria-controls={listId}
        aria-label="Search champion"
        placeholder="Search champion"
        autoComplete="off"
        autoFocus
        disabled={disabled}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      <ul id={listId} role="listbox" aria-label="Matching champions" className="flex flex-col">
        {results.map((champion, index) => (
          <li key={champion.id} role="presentation">
            <button
              type="button"
              role="option"
              id={keys.optionId(index)}
              aria-selected={index === keys.active}
              tabIndex={-1}
              onClick={() => onPick(champion)}
              className="hover:bg-surface-2 focus-visible:bg-surface-2 aria-selected:bg-surface-2 text-small text-fg flex h-11 w-full cursor-pointer items-center gap-3 rounded-md px-2 text-left"
            >
              <ClassIcon championClass={champion.championClass} size={14} />
              <span className="min-w-0 flex-1 truncate">{champion.name}</span>
              <span className="text-caption text-fg-muted shrink-0">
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
