/** How long the attack phase of a war lasts in the game: 1 day and 20 hours. */
export const ATTACK_HOURS = 44;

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
