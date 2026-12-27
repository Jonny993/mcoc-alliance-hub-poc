import { matchmakingAt, gameDate } from "@mcoc/game-data/calendar";

/**
 * When the wars of an alliance usually end, stored as the minutes before the game's matchmaking
 * time. That is 22:00 in Rome, so 30 is 21:30, and it follows the game through daylight saving.
 */
export const DEFAULT_END_EARLY_MINUTES = 30;
export const MAX_END_EARLY_MINUTES = 12 * 60;

export function parseEndEarly(value: string | undefined): number {
  const minutes = value === undefined ? NaN : Number(value);
  return Number.isInteger(minutes) && minutes >= 0 && minutes <= MAX_END_EARLY_MINUTES
    ? minutes
    : DEFAULT_END_EARLY_MINUTES;
}

const DAY_MINUTES = 24 * 60;

/** How long before the matchmaking time of its day an instant is, in minutes of the clock. */
export function minutesEarly(end: Date): number {
  const minutes = Math.round((matchmakingAt(gameDate(end)).getTime() - end.getTime()) / 60_000);
  return (minutes + DAY_MINUTES) % DAY_MINUTES;
}
