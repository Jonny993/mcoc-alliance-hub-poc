/**
 * The number of a war. The calendar numbers the wars of a period from 1; a season typed by hand or
 * a war deleted can leave the app's own numbers ahead of it, and a number is never used twice.
 */
export function warNumber(lastNumber: number | undefined, calendarNumber?: number): number {
  return Math.max(calendarNumber ?? 0, (lastNumber ?? 0) + 1);
}

/** A war of the calendar: its number in the period and when matchmaking opens. */
export interface CalendarWar {
  number: number;
  opensAt: Date;
}

export interface NextWars {
  /** Number the "Open war" button proposes, which is the one the war now on would take. */
  byHand: number;
  /**
   * What the app does by itself next: the war that opens, or why none does. Undefined when the
   * calendar does not follow this season.
   */
  automatic:
    | { kind: "opens"; number: number; at: Date }
    | { kind: "none-left" }
    | { kind: "not-played" }
    | undefined;
}

/**
 * The numbers to show for the next war of a season.
 * @param lastNumber Number of the latest war of the season, if any.
 * @param current The calendar's war on now, when the season is the one the calendar follows.
 * @param currentOpened Whether a war already took the matchmaking time of `current`.
 * @param next The calendar's following war, if the period has one left.
 * @param followed Whether the calendar follows this season.
 * @param plays Whether the alliance plays this kind of war.
 */
export function nextWars({
  lastNumber,
  current,
  currentOpened,
  next,
  followed,
  plays,
}: {
  lastNumber: number | undefined;
  current: CalendarWar | undefined;
  currentOpened: boolean;
  next: CalendarWar | undefined;
  followed: boolean;
  plays: boolean;
}): NextWars {
  // A war opened by hand takes the matchmaking time on now, unless a war has it already.
  const byHand = warNumber(lastNumber, currentOpened ? undefined : current?.number);
  if (!followed) return { byHand, automatic: undefined };
  if (!plays) return { byHand, automatic: { kind: "not-played" } };
  if (!next) return { byHand, automatic: { kind: "none-left" } };
  return {
    byHand,
    automatic: { kind: "opens", number: warNumber(lastNumber, next.number), at: next.opensAt },
  };
}
