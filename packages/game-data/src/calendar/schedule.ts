/**
 * The game's war calendar. Matchmaking opens Wednesday, Friday and Sunday at 13:00 Pacific time
 * (22:00 in Rome, 21:00 in the weeks where daylight saving differs), finding the opponent can take
 * four hours and the attack lasts 44.
 */
export const GAME_TIME_ZONE = "America/Los_Angeles";
export const MATCHMAKING_HOUR = 13;
export const MATCHMAKING_MAX_HOURS = 4;
export const ATTACK_HOURS = 44;
/** Sunday, Wednesday and Friday, as `Date.getUTCDay` numbers. */
export const WAR_DAYS: readonly number[] = [0, 3, 5];
/** The usual length of an off season and of a season, when Kabam has not said. */
export const OFF_SEASON_DAYS = 14;
export const SEASON_DAYS = 28;

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

export type PeriodKind = "season" | "off_season";

/** A season or off season of the game. Dates are `YYYY-MM-DD` in the game's time zone. */
export interface Period {
  /** An off season carries the number of the season it follows. */
  number: number;
  kind: PeriodKind;
  startsOn: string;
  /** The day the next one starts; null while nobody said. */
  endsOn: string | null;
}

/** Where a period comes in the game's history. */
export const periodOrder = (period: { number: number; kind: PeriodKind }): number =>
  period.number * 2 + (period.kind === "off_season" ? 1 : 0);

export const addDays = (date: string, days: number): string =>
  new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY).toISOString().slice(0, 10);

const zoneParts = new Intl.DateTimeFormat("en-US", {
  timeZone: GAME_TIME_ZONE,
  hourCycle: "h23",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

/** How far the game's clock is from UTC at an instant, in milliseconds. */
function zoneOffset(at: number): number {
  const parts = Object.fromEntries(zoneParts.formatToParts(at).map((p) => [p.type, p.value]));
  const local = Date.UTC(
    Number(parts.year),
    Number(parts.month) - 1,
    Number(parts.day),
    Number(parts.hour),
    Number(parts.minute),
    Number(parts.second),
  );
  return local - Math.floor(at / 1000) * 1000;
}

/** The instant matchmaking opens on a day of the game's calendar. */
export function matchmakingAt(date: string): Date {
  const wall = Date.parse(`${date}T00:00:00Z`) + MATCHMAKING_HOUR * HOUR;
  return new Date(wall - zoneOffset(wall - zoneOffset(wall)));
}

/** The day, in the game's time zone, of an instant. */
export const gameDate = (at: Date): string =>
  new Date(at.getTime() + zoneOffset(at.getTime())).toISOString().slice(0, 10);

const isWarDay = (date: string) => WAR_DAYS.includes(new Date(`${date}T00:00:00Z`).getUTCDay());

/** The period going on at an instant: the latest one whose first matchmaking time has passed. */
export function periodAt<T extends Period>(periods: readonly T[], at: Date): T | undefined {
  const started = periods
    .filter((period) => matchmakingAt(period.startsOn) <= at)
    .sort((a, b) => periodOrder(a) - periodOrder(b));
  const current = started.at(-1);
  if (!current) return undefined;
  // Nothing is going on after the end of the last period known.
  return current.endsOn && matchmakingAt(current.endsOn) <= at ? undefined : current;
}

/** The end of a period, assumed from its usual length when unknown. */
export const periodEnd = (period: Period): string =>
  period.endsOn ??
  addDays(period.startsOn, period.kind === "season" ? SEASON_DAYS : OFF_SEASON_DAYS);

/** The matchmaking times of a period, in order: one per war. */
export function warSlots(period: Period): Date[] {
  const slots: Date[] = [];
  for (let day = period.startsOn; day < periodEnd(period); day = addDays(day, 1)) {
    if (isWarDay(day)) slots.push(matchmakingAt(day));
  }
  return slots;
}

/** The war of a period going on at an instant: its number from 1 and when matchmaking opened. */
export function warAt(period: Period, at: Date): { number: number; opensAt: Date } | undefined {
  const passed = warSlots(period).filter((slot) => slot <= at);
  const opensAt = passed.at(-1);
  return opensAt && { number: passed.length, opensAt };
}

/** The next war of a period after an instant: its number from 1 and when matchmaking opens. */
export function nextWarAt(period: Period, at: Date): { number: number; opensAt: Date } | undefined {
  const slots = warSlots(period);
  const index = slots.findIndex((slot) => slot > at);
  const opensAt = slots[index];
  return opensAt && { number: index + 1, opensAt };
}

/** The latest an attack can end: the opponent is found at the end of matchmaking. */
export const latestAttackEnd = (opensAt: Date): Date =>
  new Date(opensAt.getTime() + (MATCHMAKING_MAX_HOURS + ATTACK_HOURS) * HOUR);

/**
 * When an attack an officer says has started ends: 44 hours later, but never later than the
 * matchmaking time allows, so opening it late does not move the end.
 */
export function attackEnd(startedAt: Date, opensAt: Date | null): Date {
  const fromStart = startedAt.getTime() + ATTACK_HOURS * HOUR;
  return new Date(opensAt ? Math.min(fromStart, latestAttackEnd(opensAt).getTime()) : fromStart);
}
