import { formatTime } from "@/lib/clock";

/** How long the attack phase of a war lasts in the game: 1 day and 20 hours. */
export const ATTACK_HOURS = 44;

/**
 * The attack starts this long after matchmaking opens: 23:00 in Rome when matchmaking opens at
 * 22:00. It is counted from the matchmaking instant, so it follows daylight saving with the game.
 */
export const ATTACK_START_DELAY_MINUTES = 60;

/** Nobody is reminded from 23:00 to 08:00 of their own time. */
const NIGHT_FROM = 23;
const NIGHT_TO = 8;

/** For who has not opened the app since their time zone is kept. */
const DEFAULT_TIME_ZONE = "Europe/Rome";

/** The clock of a run is never exact: one that comes a little early still counts. */
export const EARLY_MINUTES = 15;

export function isTimeZone(value: string): boolean {
  try {
    new Intl.DateTimeFormat("en", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

/** Whether it is night for somebody in this time zone. */
export function isNight(timeZone: string | null, now: Date): boolean {
  const hour = Number(
    new Intl.DateTimeFormat("en", {
      hour: "numeric",
      hourCycle: "h23",
      timeZone: timeZone && isTimeZone(timeZone) ? timeZone : DEFAULT_TIME_ZONE,
    }).format(now),
  );
  return hour >= NIGHT_FROM || hour < NIGHT_TO;
}

/** Who has not said they joined is asked once more this long before the attack ends. */
export const LAST_CALL_MINUTES = 120;
/** Not to somebody asked, or answering, this shortly before that. */
export const LAST_CALL_GAP_MINUTES = 30;

const QUARTER = 15 * 60_000;

/** When the next reminder can come, out of the night; null when the attack ends before it. */
export function nextReminder(input: {
  /** The last answer or reminder: the hours count from it. */
  askedAt: number;
  everyHours: number;
  timeZone: string | null;
  endsAt: number;
}): number | null {
  let at = input.askedAt + input.everyHours * 60 * 60_000;
  // Every time zone is a whole number of quarters away, so this stops exactly at 08:00.
  while (isNight(input.timeZone, new Date(at))) at = (Math.floor(at / QUARTER) + 1) * QUARTER;
  const regular = at < input.endsAt ? at : null;
  // The last call comes first when the regular one would be later, or too late.
  const lastCall = input.endsAt - LAST_CALL_MINUTES * 60_000;
  const due =
    input.askedAt < lastCall - LAST_CALL_GAP_MINUTES * 60_000 &&
    !isNight(input.timeZone, new Date(lastCall));
  return due && (regular === null || regular > lastCall) ? lastCall : regular;
}

/** Says after "Not yet" what happens next. */
export function nextReminderText(
  input: Parameters<typeof nextReminder>[0],
  now: number,
  /** The reader is used to AM and PM. */
  amPm: boolean,
): string {
  const at = nextReminder(input);
  if (at === null) return "no more reminders";
  // A run that is late: no promise about a time already gone.
  if (at <= now) return `we ask again every ${input.everyHours} hours`;
  const timeZone =
    input.timeZone && isTimeZone(input.timeZone) ? input.timeZone : DEFAULT_TIME_ZONE;
  return `we ask again after ${formatTime(at, timeZone, amPm)}`;
}

/** Null until somebody answers. */
export type Answer = boolean | null;

export interface CheckedPlayer {
  memberId: number;
  name: string;
  joined: Answer;
  /** Why the reminder cannot reach them. */
  unreachable: "no-account" | "off" | null;
}

/** Who is missing first, then by name. */
export function byMissing(a: CheckedPlayer, b: CheckedPlayer): number {
  return Number(a.joined === true) - Number(b.joined === true) || a.name.localeCompare(b.name);
}

/** The players a reminder would go to. */
export const toRemind = (players: readonly CheckedPlayer[]) =>
  players.filter((player) => player.joined !== true && player.unreachable === null);
