import { addDays, OFF_SEASON_DAYS, periodOrder, SEASON_DAYS, type Period } from "./schedule";

/** Kabam's posts about Alliance War, over the site's public WordPress API. */
export const ANNOUNCEMENTS_URL =
  "https://playcontestofchampions.com/wp-json/wp/v2/posts?search=alliance+war+season&per_page=20&_fields=slug,link,content";

export interface Announcement {
  slug: string;
  link: string;
  content: { rendered: string };
}

export interface AnnouncedPeriod extends Period {
  sourceUrl: string;
}

const MONTHS = [
  "january",
  "february",
  "march",
  "april",
  "may",
  "june",
  "july",
  "august",
  "september",
  "october",
  "november",
  "december",
];

const DATE = new RegExp(`\\b(${MONTHS.join("|")}) (\\d{1,2})(?:st|nd|rd|th)?(?:,? (\\d{4}))?`, "i");

const toIso = (year: number, month: number, day: number) =>
  `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

/** The text of a post, one block per line. */
const lines = (html: string) =>
  html
    .replace(/<\/(h\d|p|li|ul|div|strong)>|<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;|&#160;/g, " ")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

/**
 * The periods one post announces. "Season N" starts its season; "Pre-Season N" is the off season
 * before it, which the app numbers after the season it follows (N - 1).
 */
export function parseAnnouncement(post: Announcement): AnnouncedPeriod[] {
  const season = /^alliance-war-season-(\d+)$/.exec(post.slug)?.[1];
  if (!season) return [];
  const number = Number(season);
  const starts: Partial<Record<"pre" | "season", string>> = {};
  let endsOn: string | null = null;
  let date: string | undefined;
  let startYear: number | undefined;
  for (const line of lines(post.content.rendered)) {
    const found = DATE.exec(line);
    if (found) {
      const month = MONTHS.indexOf(found[1]!.toLowerCase()) + 1;
      const day = Number(found[2]);
      if (found[3]) {
        startYear ??= Number(found[3]);
        date = toIso(Number(found[3]), month, day);
      }
      // "Season 72 will end on February 3rd": no year, the first one after the start.
      const end = new RegExp(`season ${number} will end`, "i").test(line);
      if (end && startYear) {
        const year = found[3] ? Number(found[3]) : startYear;
        const guess = toIso(year, month, day);
        endsOn = starts.season && guess < starts.season ? toIso(year + 1, month, day) : guess;
      }
    }
    const kickoff = new RegExp(`(pre[- ]?)?season ${number} kicks off`, "i").exec(line);
    if (kickoff && date) starts[kickoff[1] ? "pre" : "season"] ??= date;
  }
  const periods: AnnouncedPeriod[] = [];
  if (starts.pre) {
    periods.push({
      number: number - 1,
      kind: "off_season",
      startsOn: starts.pre,
      endsOn: starts.season ?? null,
      sourceUrl: post.link,
    });
  }
  if (starts.season) {
    periods.push({
      number,
      kind: "season",
      startsOn: starts.season,
      endsOn,
      sourceUrl: post.link,
    });
  }
  return periods;
}

/**
 * The periods that should follow the last known one, at the usual lengths, so the calendar never
 * runs out while an announcement is late. Enough of them to cover `until`.
 */
export function estimatePeriods(last: Period, until: string): Period[] {
  const added: Period[] = [];
  let previous = last;
  while ((previous.endsOn ?? previous.startsOn) <= until) {
    const startsOn =
      previous.endsOn ??
      addDays(previous.startsOn, previous.kind === "season" ? SEASON_DAYS : OFF_SEASON_DAYS);
    const next: Period =
      previous.kind === "season"
        ? {
            number: previous.number,
            kind: "off_season",
            startsOn,
            endsOn: addDays(startsOn, OFF_SEASON_DAYS),
          }
        : {
            number: previous.number + 1,
            kind: "season",
            startsOn,
            endsOn: addDays(startsOn, SEASON_DAYS),
          };
    added.push(next);
    previous = next;
  }
  return added;
}

export type PeriodSource = "kabam" | "estimated" | "manual";

export interface StoredPeriod extends Period {
  source: PeriodSource;
}

/**
 * The periods to write: what Kabam announced (never over a date the hub admin typed), then
 * estimates up to `until`. An end left open is the start of the period that follows.
 */
export function planCalendar(
  stored: readonly StoredPeriod[],
  announced: readonly AnnouncedPeriod[],
  until: string,
): (StoredPeriod & { sourceUrl?: string })[] {
  const merged = new Map<number, StoredPeriod & { sourceUrl?: string }>(
    stored.map((period) => [periodOrder(period), period]),
  );
  const changed = new Set<number>();
  const put = (period: StoredPeriod & { sourceUrl?: string }) => {
    const order = periodOrder(period);
    const old = merged.get(order);
    merged.set(order, period);
    if (!old || old.startsOn !== period.startsOn || old.endsOn !== period.endsOn) {
      changed.add(order);
    } else if (old.source !== period.source) changed.add(order);
  };

  for (const period of announced) {
    const old = merged.get(periodOrder(period));
    if (old?.source === "manual") continue;
    // A later post without an end does not erase one already known.
    const endsOn = period.endsOn ?? (old?.source === "kabam" ? old.endsOn : null);
    put({ ...period, endsOn, source: "kabam" });
  }

  // A period ends the day the next one starts.
  const ordered = () => [...merged.entries()].sort(([a], [b]) => a - b);
  const known = ordered();
  for (const [index, [order, period]] of known.entries()) {
    const next = known[index + 1];
    if (next && next[0] === order + 1 && period.source !== "manual") {
      if (period.endsOn !== next[1].startsOn) put({ ...period, endsOn: next[1].startsOn });
    }
  }

  const last = ordered().at(-1)?.[1];
  if (last) {
    for (const period of estimatePeriods(last, until)) put({ ...period, source: "estimated" });
  }
  return ordered()
    .filter(([order]) => changed.has(order))
    .map(([, period]) => period);
}
