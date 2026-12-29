"use client";

import { Button } from "@mcoc/ui/button";
import { NativeSelect } from "@mcoc/ui/input";
import type { Route } from "next";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";

import { hiddenIds, navGroups } from "@/features/shell/navigation";

import { loggedSections } from "./paths";
import { sectionName } from "./sections";

export interface FilterValues {
  user: string;
  section: string;
  /** "all", or the id of an alliance. */
  alliance: string;
}

/** The sections the menu shows: what is not built yet or not in the menu stays out of the list. */
const menuIds = new Set(navGroups.flatMap((group) => group.items.map((entry) => entry.id)));
const filterSections = loggedSections.filter(
  (id) => id === "settings" || (menuIds.has(id) && !hiddenIds.includes(id)),
);

/**
 * Person, section and alliance. A change filters at once: the page loads again with the new
 * address, the same three reads as before and nothing more. Reset goes back to the defaults.
 */
export function ActivityFilters({
  values,
  people,
  alliances,
  active,
  resetTo,
}: {
  values: FilterValues;
  people: { userId: string; name: string }[];
  alliances: { id: number; tag: string }[];
  /** Whether anything differs from what the page shows when it opens; if not, Reset is off. */
  active: boolean;
  resetTo: string | undefined;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();
  const [pending, startTransition] = useTransition();
  const change = (key: string, value: string) => {
    const next = new URLSearchParams(search.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    next.delete("page");
    startTransition(() => router.replace(`${pathname}?${next.toString()}` as Route));
  };
  return (
    <div
      aria-busy={pending}
      className={`grid grid-cols-2 gap-2 transition-opacity sm:flex sm:flex-wrap ${pending ? "opacity-60" : ""}`}
    >
      <NativeSelect
        aria-label="Person"
        className="sm:w-44"
        key={`user-${values.user}`}
        defaultValue={values.user}
        onChange={(event) => change("user", event.target.value)}
      >
        <option value="">Anybody</option>
        {[...people]
          .sort((a, b) => a.name.localeCompare(b.name))
          .map((person) => (
            <option key={person.userId} value={person.userId}>
              {person.name}
            </option>
          ))}
      </NativeSelect>
      <NativeSelect
        aria-label="Section"
        className="sm:w-44"
        key={`section-${values.section}`}
        defaultValue={values.section}
        onChange={(event) => change("section", event.target.value)}
      >
        <option value="">Any section</option>
        {filterSections.map((id) => (
          <option key={id} value={id}>
            {sectionName(id)}
          </option>
        ))}
      </NativeSelect>
      <NativeSelect
        aria-label="Alliance"
        className="col-span-2 sm:w-44"
        key={`alliance-${values.alliance}`}
        defaultValue={values.alliance}
        onChange={(event) => change("alliance", event.target.value)}
      >
        <option value="all">All alliances</option>
        {alliances.map((alliance) => (
          <option key={alliance.id} value={alliance.id}>
            {alliance.tag}
          </option>
        ))}
      </NativeSelect>
      <Button
        className="col-span-2 sm:col-span-1"
        disabled={!active || pending}
        onClick={() =>
          startTransition(() =>
            router.replace((resetTo ? `${pathname}?from=${resetTo}` : pathname) as Route),
          )
        }
      >
        Reset filters
      </Button>
    </div>
  );
}
