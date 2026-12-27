"use client";

import { NativeSelect } from "@mcoc/ui/input";
import type { Route } from "next";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

export interface StatOption {
  value: string;
  count: number;
  /** Where picking it leads, with every other filter kept. */
  href: string;
}

/** One stat of a Statcast as a select: a dozen values are too many for a row of chips. */
export function StatSelect({
  label,
  value,
  anyHref,
  options,
}: {
  label: string;
  value: string | undefined;
  anyHref: string;
  options: readonly StatOption[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [picked, setPicked] = useState(value ?? "");
  const [source, setSource] = useState(value);
  // The page changed the filter (reset, back button): follow it.
  if (source !== value) {
    setSource(value);
    setPicked(value ?? "");
  }
  return (
    <label
      aria-busy={pending}
      className="text-small text-fg-muted flex min-w-0 flex-1 flex-col gap-1 md:max-w-64"
    >
      {label}
      <NativeSelect
        value={picked}
        onChange={(event) => {
          const next = event.target.value;
          setPicked(next);
          const href = options.find((option) => option.value === next)?.href ?? anyHref;
          startTransition(() => router.push(href as Route, { scroll: false }));
        }}
        className={pending ? "motion-safe:animate-pulse" : undefined}
      >
        <option value="">Any</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.value} ({option.count})
          </option>
        ))}
      </NativeSelect>
    </label>
  );
}
