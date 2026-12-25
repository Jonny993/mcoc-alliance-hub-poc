"use client";

import { championClassLabels } from "@mcoc/ui/champion-card";
import { Chip, ChipCount, ChipPending } from "@mcoc/ui/chip";
import { ClassIcon } from "@mcoc/ui/class-icon";
import type { ChampionClass } from "@mcoc/db/schema";
import type { Route } from "next";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { compareClasses } from "@/lib/class-order";

import { FilterRow } from "./filter-row";
import {
  rosterQuery,
  showFilterRow,
  toggleValue,
  type RosterFacets,
  type RosterFilters,
  type RosterQueryInput,
} from "./filters";
import { ascensionLabel } from "./schema";

const descending = (a: number, b: number) => b - a;

type ChipKey = "stars" | "rank" | "ascension" | "championClasses" | "toVerify";

/** The filters after one chip is clicked: its value is added, or removed when it is already there. */
function withChip(filters: RosterFilters, key: ChipKey, value: number | ChampionClass | boolean) {
  switch (key) {
    case "toVerify":
      return { ...filters, toVerify: !filters.toVerify };
    case "championClasses":
      return {
        ...filters,
        championClasses: toggleValue(
          filters.championClasses,
          value as ChampionClass,
          compareClasses,
        ),
      };
    default:
      return { ...filters, [key]: toggleValue(filters[key], value as number, descending) };
  }
}

interface ChipData {
  id: string;
  key: ChipKey;
  value: number | ChampionClass | boolean;
  text: string;
  count?: number;
  on: boolean;
}

export interface RosterFilterChipsProps {
  /** `/<alliance>/roster`. */
  pathname: string;
  member: number;
  playerView: boolean;
  sort: RosterQueryInput["sort"];
  filters: RosterFilters;
  defaults: RosterFilters;
  facets: RosterFacets;
  verifyCount: number;
}

/**
 * The filter chips of the roster. A click updates the chips at once and builds on what the chips show,
 * not on the filters the server rendered, so two clicks in quick succession both count.
 */
export function RosterFilterChips({
  pathname,
  member,
  playerView,
  sort,
  filters,
  defaults,
  facets,
  verifyCount,
}: RosterFilterChipsProps) {
  const router = useRouter();
  const [intent, setIntent] = useState(filters);
  const [source, setSource] = useState(filters);
  const [pendingChip, setPendingChip] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  // The server has new filters (a navigation committed): they become the reference again.
  if (source !== filters) {
    setSource(filters);
    setIntent(filters);
  }

  const select = (chip: ChipData) => {
    const next = withChip(intent, chip.key, chip.value);
    setIntent(next);
    setPendingChip(chip.id);
    const query = new URLSearchParams(
      rosterQuery({ member, playerView, filters: next, sort, defaults }),
    );
    const href = query.size > 0 ? `${pathname}?${query}` : pathname;
    startTransition(() => router.push(href as Route, { scroll: false }));
  };

  const rows: { label: string; chips: ChipData[]; key: string }[] = [
    {
      label: "Rarity",
      key: "stars",
      chips: facets.stars.map(({ value, count }) => ({
        id: `stars-${value}`,
        key: "stars",
        value,
        text: `${value}★`,
        count,
        on: intent.stars.includes(value),
      })),
    },
    {
      label: "Rank",
      key: "rank",
      chips: facets.rank.map(({ value, count }) => ({
        id: `rank-${value}`,
        key: "rank",
        value,
        text: `R${value}`,
        count,
        on: intent.rank.includes(value),
      })),
    },
    {
      label: "Ascension",
      key: "ascension",
      chips: facets.ascension.map(({ value, count }) => ({
        id: `asc-${value}`,
        key: "ascension",
        value,
        text: ascensionLabel(value),
        count,
        on: intent.ascension.includes(value),
      })),
    },
  ];

  return (
    <>
      {rows
        .filter((row) => showFilterRow(row.chips))
        .map((row) => (
          <FilterRow key={row.key} label={row.label}>
            {row.chips.map((chip) => (
              <ChipButton
                key={chip.id}
                chip={chip}
                pending={isPending && pendingChip === chip.id}
                onSelect={select}
              />
            ))}
          </FilterRow>
        ))}
      {(intent.championClasses.length > 0 || facets.championClass.length > 1) && (
        <FilterRow label="Class">
          {facets.championClass.map(({ value, count }) => {
            const chip: ChipData = {
              id: `class-${value}`,
              key: "championClasses",
              value,
              text: championClassLabels[value],
              count,
              on: intent.championClasses.includes(value),
            };
            return (
              <ChipButton
                key={chip.id}
                chip={chip}
                pending={isPending && pendingChip === chip.id}
                onSelect={select}
                icon={<ClassIcon championClass={value} size={14} />}
              />
            );
          })}
        </FilterRow>
      )}
      {(intent.toVerify || verifyCount > 0) && (
        <FilterRow label="Check">
          <ChipButton
            chip={{
              id: "verify",
              key: "toVerify",
              value: true,
              text: "To verify",
              count: verifyCount,
              on: intent.toVerify,
            }}
            pending={isPending && pendingChip === "verify"}
            onSelect={select}
          />
        </FilterRow>
      )}
    </>
  );
}

function ChipButton({
  chip,
  pending,
  onSelect,
  icon,
}: {
  chip: ChipData;
  pending: boolean;
  onSelect: (chip: ChipData) => void;
  icon?: React.ReactNode;
}) {
  return (
    <Chip selected={chip.on} onClick={() => onSelect(chip)}>
      {icon}
      <span className={icon ? "max-md:sr-only" : undefined}>{chip.text}</span>
      {chip.count !== undefined && <ChipCount hideOnPhone>{chip.count}</ChipCount>}
      {pending && <ChipPending selected={chip.on} />}
    </Chip>
  );
}
