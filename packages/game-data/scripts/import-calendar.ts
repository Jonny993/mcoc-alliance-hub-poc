/**
 * Reads Kabam's Alliance War announcements into the game calendar.
 *
 * Usage: pnpm --filter @mcoc/game-data import:calendar [--dry-run]
 * Reads DATABASE_URL (falls back to the root .env). --dry-run reads and prints, writes nothing.
 *
 * Never overwrites a period the hub admin typed. When the announcements cannot be read, the
 * calendar is still filled ahead with estimates and the run fails, so somebody is told.
 */
import { fileURLToPath } from "node:url";

import { createDatabase } from "@mcoc/db";

import {
  ANNOUNCEMENTS_URL,
  parseAnnouncement,
  planCalendar,
  type AnnouncedPeriod,
  type Announcement,
} from "../src/calendar/announcements";
import { addDays, gameDate } from "../src/calendar/schedule";
import { loadPeriods, savePeriods } from "../src/calendar/store";

try {
  process.loadEnvFile(fileURLToPath(new URL("../../../.env", import.meta.url)));
} catch {
  // No root .env file: rely on the environment.
}

/** How far ahead the calendar is kept. */
const DAYS_AHEAD = 45;

const dryRun = process.argv.includes("--dry-run");
const url = process.env.DATABASE_URL;
if (!dryRun && !url) {
  console.error("DATABASE_URL is required (or pass --dry-run).");
  process.exit(1);
}

async function readAnnouncements(): Promise<AnnouncedPeriod[]> {
  const response = await fetch(ANNOUNCEMENTS_URL, {
    headers: { "user-agent": "mcoc-alliance-hub calendar sync" },
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) throw new Error(`The announcements answered ${response.status}.`);
  const posts = (await response.json()) as Announcement[];
  // Newest first: an older post never wins over a newer one.
  const periods = posts.toReversed().flatMap(parseAnnouncement);
  if (periods.length === 0) throw new Error("No season could be read from the announcements.");
  return periods;
}

let announced: AnnouncedPeriod[] = [];
try {
  announced = await readAnnouncements();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}

const db = url ? createDatabase(url) : null;
const stored = db ? await loadPeriods(db) : [];
const today = gameDate(new Date());
// Older announcements would only bring back periods nobody plays any more.
const recent = announced.filter((period) => period.startsOn >= addDays(today, -90));
const writes = planCalendar(stored, recent, addDays(today, DAYS_AHEAD));
for (const period of writes) {
  console.warn(
    `${period.kind} ${period.number}: ${period.startsOn} to ${period.endsOn ?? "?"} (${period.source})`,
  );
}
if (db && !dryRun) await savePeriods(db, writes);
console.warn(`${writes.length} period(s) ${dryRun ? "to write" : "written"}.`);
