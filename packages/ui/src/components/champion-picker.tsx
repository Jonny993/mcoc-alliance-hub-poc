"use client";

import { useId, useMemo, useState } from "react";

import { cn } from "../lib/cn";
import { championClassLabels, ChampionCard, type ChampionClass } from "./champion-card";
import { Chip } from "./chip";
import { championClassOrder } from "./class-bar";
import { ClassIcon } from "./class-icon";
import { SearchField } from "./input";

export interface PickerChampion {
  id: string;
  name: string;
  championClass: ChampionClass;
  imageUrl?: string | null | undefined;
}

export interface ChampionPickerProps {
  champions: PickerChampion[];
  /** Called with the champion the player taps. */
  onSelect: (champion: PickerChampion) => void;
  /** Id of the selected champion, shown with an accent outline. */
  selectedId?: string | undefined;
  /** Accessible name of the list, for example "Champions". */
  label?: string;
  className?: string;
}

/** Case- and accent-insensitive "contains" match. */
export function matchesName(name: string, query: string): boolean {
  const fold = (s: string) =>
    s
      .normalize("NFD")
      .replace(/\p{Diacritic}/gu, "")
      .toLowerCase();
  return fold(name).includes(fold(query.trim()));
}

/**
 * Searchable champion list, filtered by class chips. Used to pick a defender, an attacker or a
 * ban. Filtering is local: pass a list that is already small enough to render (a few hundred).
 */
export function ChampionPicker({
  champions,
  onSelect,
  selectedId,
  label = "Champions",
  className,
}: ChampionPickerProps) {
  const [query, setQuery] = useState("");
  const [classFilter, setClassFilter] = useState<ChampionClass | null>(null);
  const listId = useId();

  const visible = useMemo(
    () =>
      champions.filter(
        (c) =>
          (classFilter === null || c.championClass === classFilter) &&
          (query.trim() === "" || matchesName(c.name, query)),
      ),
    [champions, query, classFilter],
  );

  return (
    <div data-slot="champion-picker" className={cn("flex flex-col gap-3", className)}>
      <SearchField
        placeholder="Search by name"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        aria-controls={listId}
      />
      <div
        role="group"
        aria-label="Filter by class"
        className="flex [scrollbar-width:none] gap-2 overflow-x-auto"
      >
        {championClassOrder.map((c) => (
          <Chip
            key={c}
            selected={classFilter === c}
            onClick={() => setClassFilter(classFilter === c ? null : c)}
          >
            <ClassIcon championClass={c} size={11} />
            {championClassLabels[c]}
          </Chip>
        ))}
      </div>
      <p role="status" className="text-caption text-fg-muted">
        {visible.length === 1 ? "1 champion" : `${visible.length} champions`}
      </p>
      <ul
        id={listId}
        aria-label={label}
        className="grid grid-cols-3 gap-3 md:grid-cols-4 lg:grid-cols-5"
      >
        {visible.map((champion) => (
          <li key={champion.id} className="relative min-w-0">
            <ChampionCard
              aria-hidden
              name={champion.name}
              championClass={champion.championClass}
              imageUrl={champion.imageUrl}
            />
            <button
              type="button"
              aria-label={champion.name}
              aria-pressed={selectedId === champion.id}
              onClick={() => onSelect(champion)}
              className="rounded-card focus-visible:outline-accent-ink aria-pressed:outline-accent-ink absolute inset-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 aria-pressed:outline-2"
            />
          </li>
        ))}
      </ul>
    </div>
  );
}
