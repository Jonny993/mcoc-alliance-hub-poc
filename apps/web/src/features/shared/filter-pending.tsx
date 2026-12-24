"use client";

import { useLinkStatus } from "next/link";

import { ChipPending } from "@mcoc/ui/chip";

/**
 * Inside the link of a filter chip: while the filtered list loads, the chip already looks the way
 * it is going to (`selected`). Sort chips and actions use `LinkPending` instead.
 */
export function FilterPending({ selected }: { selected: boolean }) {
  const { pending } = useLinkStatus();
  return pending ? <ChipPending selected={selected} /> : null;
}
