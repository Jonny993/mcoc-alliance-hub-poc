"use client";

import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@mcoc/ui/sheet";
import { cn } from "@mcoc/ui/lib/cn";
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { useState } from "react";

import { PageLoading } from "@/features/shared/page-loading";

export interface WarPickerItem {
  id: number;
  /** "War 12" or "Prep 2". */
  label: string;
  tier: number;
  /** "[GLD] Golden Gate Avengers"; empty when no opponent is set. */
  opponent: string;
  result: "won" | "lost" | "drawn" | null;
  href: string;
}

const resultText = { won: "Won", lost: "Lost", drawn: "Drawn" } as const;

const stepClass =
  "border-line rounded-card inline-flex size-11 shrink-0 items-center justify-center border";

/**
 * Switches between the wars of the season on one fixed-size row: arrows for the previous and
 * the next war, and a list with every war (opponent and result) behind the middle button.
 * Wars are given newest first.
 */
export function WarPicker({
  wars,
  currentId,
  title,
  planned,
}: {
  wars: WarPickerItem[];
  currentId: number | undefined;
  title: string;
  /** The wars the season plans (set in the admin), at least the ones already opened. */
  planned: number;
}) {
  const [open, setOpen] = useState(false);
  // The list stays open (with the loader over it) until the chosen war is on screen.
  const [shownId, setShownId] = useState(currentId);
  if (shownId !== currentId) {
    setShownId(currentId);
    setOpen(false);
  }
  const index = wars.findIndex((w) => w.id === currentId);
  const current = wars[index];
  const older = index >= 0 ? wars[index + 1] : undefined;
  const newer = index > 0 ? wars[index - 1] : undefined;

  const step = (target: WarPickerItem | undefined, label: string, icon: React.ReactNode) =>
    target ? (
      <Link
        href={target.href as Route}
        aria-label={label}
        className={cn(stepClass, "hover:border-accent-ink")}
      >
        {icon}
        <PageLoading />
      </Link>
    ) : (
      <span aria-hidden className={cn(stepClass, "opacity-40")}>
        {icon}
      </span>
    );

  return (
    <nav aria-label="Wars" className="flex items-center gap-2">
      {step(older, "Previous war", <ChevronLeft aria-hidden className="size-5" />)}
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger className="border-line rounded-card hover:border-accent-ink flex min-h-11 min-w-0 flex-1 items-center justify-between gap-2 border px-4 font-semibold">
          <span className="truncate">{current?.label ?? "Wars"}</span>
          <span className="text-small text-fg-muted flex shrink-0 items-center gap-1.5 font-normal">
            of {Math.max(planned, wars.length)}
            <ChevronDown aria-hidden className="size-4" />
          </span>
        </SheetTrigger>
        <SheetContent>
          <SheetTitle>{title}</SheetTitle>
          <SheetDescription className="sr-only">Choose the war to look at.</SheetDescription>
          <ul className="-mx-1 flex flex-col gap-1 overflow-y-auto">
            {wars.map((w) => (
              <li key={w.id}>
                <Link
                  href={w.href as Route}
                  aria-current={w.id === currentId ? "true" : undefined}
                  className={cn(
                    "rounded-card flex min-h-14 items-center justify-between gap-3 border border-transparent px-3 py-2",
                    "hover:bg-surface-2 aria-[current=true]:border-accent-ink aria-[current=true]:bg-accent-soft",
                  )}
                >
                  <span className="flex min-w-0 flex-col">
                    <span className="font-semibold">
                      {w.label} · T{w.tier}
                    </span>
                    {w.opponent && (
                      <span className="text-small text-fg-muted truncate">{w.opponent}</span>
                    )}
                  </span>
                  <PageLoading />
                  <span
                    className={cn(
                      "text-small flex shrink-0 items-center gap-1.5 font-semibold",
                      w.result === "won" && "text-success",
                      w.result === "lost" && "text-danger",
                      !w.result && "text-fg-muted font-normal",
                    )}
                  >
                    {w.result ? resultText[w.result] : "No result yet"}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </SheetContent>
      </Sheet>
      {step(newer, "Next war", <ChevronRight aria-hidden className="size-5" />)}
    </nav>
  );
}
