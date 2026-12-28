"use client";

import { useHydrated } from "@mcoc/ui/lib/use-hydrated";

import type { NextWars } from "@/features/calendar/numbering";
import { formatTime } from "@/lib/clock";

import { warLabel } from "./types";

const day = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short" });

/** "Wed 30 Dec, 22:00" on the reader's own time zone and clock. */
const when = (time: Date, amPm: boolean) =>
  `${day.format(time).replace(",", "")}, ${formatTime(time, Intl.DateTimeFormat().resolvedOptions().timeZone, amPm)}`;

/**
 * What the war page says while the season has no war: when the next one opens by itself and, for
 * somebody who can open wars, that the one on now can be opened right away.
 */
export function NoWarYet({
  season,
  automatic,
  amPm,
  openLabel,
}: {
  season: { kind: "season" | "off_season" };
  automatic: NextWars["automatic"];
  amPm: boolean;
  /** The war the button opens; undefined when the reader cannot open wars. */
  openLabel: string | undefined;
}) {
  const hydrated = useHydrated();
  let next = "";
  if (automatic?.kind === "opens") {
    const label = warLabel(season, { number: automatic.number });
    // The time depends on the reader's time zone, so it waits for the browser.
    next = hydrated ? `${label} opens ${when(automatic.at, amPm)}.` : `${label} opens soon.`;
  } else if (automatic?.kind === "none-left") {
    next = `No more wars this ${season.kind === "season" ? "season" : "off season"}.`;
  }
  return (
    <>
      No war yet in this season. {next}
      {openLabel ? ` You can open ${openLabel} now with the button above.` : ""}
    </>
  );
}
