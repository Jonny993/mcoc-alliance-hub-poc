"use client";

import { Dialog, DialogContent, DialogTitle } from "@mcoc/ui/dialog";
import { Search } from "lucide-react";
import { useDeferredValue, useMemo, useState } from "react";

import { ChampionAvatar } from "./champion-avatar";
import type { ChampionRef } from "./queries";

/** Searchable champion grid in a dialog. Picking one (or "None") calls onPick and closes. */
export function ChampionPicker({
  open,
  onOpenChange,
  title,
  champions,
  onPick,
  allowNone = true,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  champions: ChampionRef[];
  onPick: (slug: string | undefined) => void;
  allowNone?: boolean;
}) {
  const [query, setQuery] = useState("");
  const deferred = useDeferredValue(query);
  const results = useMemo(() => {
    const needle = deferred.trim().toLocaleLowerCase("en");
    return needle
      ? champions.filter((champion) => champion.name.toLocaleLowerCase("en").includes(needle))
      : champions;
  }, [champions, deferred]);

  function pick(slug: string | undefined) {
    onPick(slug);
    onOpenChange(false);
    setQuery("");
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        aria-describedby={undefined}
        className="md:h-[min(80dvh,720px)] md:w-[min(92vw,720px)]"
      >
        <div className="border-line flex flex-col gap-3 border-b p-4 pr-14">
          <DialogTitle>{title}</DialogTitle>
          <label className="rounded-card border-line bg-bg text-fg-muted focus-within:border-accent-ink flex h-11 items-center gap-2.5 border px-3.5">
            <Search aria-hidden className="size-[18px]" />
            <span className="sr-only">Search champion</span>
            <input
              autoFocus
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search champion"
              className="text-body text-fg placeholder:text-fg-muted min-w-0 flex-1 bg-transparent outline-none"
            />
          </label>
        </div>
        <ul className="grid flex-1 grid-cols-[repeat(auto-fill,minmax(84px,1fr))] content-start gap-2 overflow-y-auto p-4">
          {allowNone && !deferred && (
            <li>
              <button
                type="button"
                onClick={() => pick(undefined)}
                className="text-caption text-fg-muted hover:bg-surface-2 flex w-full flex-col items-center gap-1.5 rounded-md p-2"
              >
                <ChampionAvatar size={52} />
                None
              </button>
            </li>
          )}
          {results.map((champion) => (
            <li key={champion.slug}>
              <button
                type="button"
                onClick={() => pick(champion.slug)}
                className="text-caption text-fg hover:bg-surface-2 flex w-full flex-col items-center gap-1.5 rounded-md p-2 text-center"
              >
                <ChampionAvatar champion={champion} size={52} />
                <span className="line-clamp-2 leading-tight">{champion.name}</span>
              </button>
            </li>
          ))}
          {results.length === 0 && (
            <li className="text-small text-fg-muted col-span-full p-2">No champion found.</li>
          )}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
