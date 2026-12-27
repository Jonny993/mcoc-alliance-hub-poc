import { describe, expect, it } from "vitest";

import { minutesEarly, parseEndEarly } from "./war-end";

describe("war end time", () => {
  it("is half an hour before matchmaking unless a usable value is stored", () => {
    expect(parseEndEarly(undefined)).toBe(30);
    expect(parseEndEarly("abc")).toBe(30);
    expect(parseEndEarly("-5")).toBe(30);
    expect(parseEndEarly("0")).toBe(0);
    expect(parseEndEarly("165")).toBe(165);
  });

  it("counts back from the matchmaking time of the day, also across midnight", () => {
    // 13:00 Pacific on 27 December is 21:00 UTC.
    expect(minutesEarly(new Date("2026-12-27T20:30:00Z"))).toBe(30);
    expect(minutesEarly(new Date("2026-12-27T21:00:00Z"))).toBe(0);
    expect(minutesEarly(new Date("2026-12-27T18:15:00Z"))).toBe(165);
    // Later than matchmaking is read as almost a day earlier.
    expect(minutesEarly(new Date("2026-12-27T21:30:00Z"))).toBe(24 * 60 - 30);
    // In summer matchmaking is an hour earlier in UTC.
    expect(minutesEarly(new Date("2026-07-05T19:30:00Z"))).toBe(30);
  });
});
