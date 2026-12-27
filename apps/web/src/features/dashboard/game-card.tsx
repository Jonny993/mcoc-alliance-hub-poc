import "server-only";

import { loadPeriods, periodAt } from "@mcoc/game-data/calendar";
import { Button } from "@mcoc/ui/button";
import { Card } from "@mcoc/ui/card";
import { SlidersHorizontal } from "lucide-react";
import Link from "next/link";

import { seasonLabel } from "@/features/defense/types";
import { db } from "@/lib/db";

const day = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC",
  weekday: "short",
  day: "numeric",
  month: "short",
});

/** The period going on and when the next one starts, when the calendar can be read. */
async function onNow() {
  try {
    const current = periodAt(await loadPeriods(db()), new Date());
    if (!current) return undefined;
    const next =
      current.kind === "off_season"
        ? { kind: "season" as const, number: current.number + 1 }
        : { kind: "off_season" as const, number: current.number };
    return {
      label: seasonLabel(current),
      next:
        current.endsOn &&
        `${seasonLabel(next)} starts ${day.format(new Date(`${current.endsOn}T00:00:00Z`))}`,
    };
  } catch (error) {
    console.error("War calendar unavailable", error);
    return undefined;
  }
}

/** The way to what every alliance shares, for those who keep it up to date. */
export async function GameCard() {
  const period = await onNow();
  return (
    <Card title="The game">
      <p className="text-small text-fg-muted">
        Seasons, globals and bans. A change here applies to every alliance.
      </p>
      <div className="border-line flex flex-wrap items-center justify-between gap-3 border-t pt-4">
        {period && (
          <div className="flex min-w-0 flex-col">
            <span className="text-body-strong text-fg">{period.label}</span>
            <span className="text-small text-fg-muted">{period.next}</span>
          </div>
        )}
        <Button asChild>
          <Link href="/commons/game-settings">
            <SlidersHorizontal aria-hidden /> Game settings
          </Link>
        </Button>
      </div>
    </Card>
  );
}
