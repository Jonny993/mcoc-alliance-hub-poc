import { describe, expect, it } from "vitest";

import {
  attackEnd,
  matchmakingAt,
  nextWarAt,
  periodAt,
  warAt,
  warSlots,
  type Period,
} from "./schedule";

const season71: Period = {
  number: 71,
  kind: "season",
  startsOn: "2026-11-18",
  endsOn: "2026-12-16",
};
const offSeason71: Period = {
  number: 71,
  kind: "off_season",
  startsOn: "2026-12-16",
  endsOn: "2027-01-08",
};

describe("war calendar", () => {
  it("opens matchmaking at 22:00 in Rome, summer and winter", () => {
    expect(matchmakingAt("2026-12-16").toISOString()).toBe("2026-12-16T21:00:00.000Z");
    expect(matchmakingAt("2026-07-15").toISOString()).toBe("2026-07-15T20:00:00.000Z");
  });

  it("counts the wars of a period", () => {
    expect(warSlots(season71)).toHaveLength(12);
  });

  it("finds the period and the war going on", () => {
    const sunday = new Date("2026-12-27T13:00:00Z");
    const period = periodAt([season71, offSeason71], sunday);
    expect(period).toBe(offSeason71);
    expect(warAt(period!, sunday)).toEqual({
      number: 5,
      opensAt: new Date("2026-12-25T21:00:00Z"),
    });
    expect(periodAt([season71], sunday)).toBeUndefined();
  });

  it("ends an attack 44 hours after it starts, within what matchmaking allows", () => {
    const opensAt = new Date("2026-12-25T21:00:00Z");
    expect(attackEnd(new Date("2026-12-25T22:15:00Z"), opensAt)).toEqual(
      new Date("2026-12-27T18:15:00Z"),
    );
    expect(attackEnd(new Date("2026-12-26T12:00:00Z"), opensAt)).toEqual(
      new Date("2026-12-27T21:00:00Z"),
    );
  });

  it("finds the next war of a period", () => {
    expect(nextWarAt(offSeason71, new Date("2026-12-28T17:00:00Z"))).toEqual({
      number: 7,
      opensAt: new Date("2026-12-30T21:00:00Z"),
    });
    // Before the first one, and after the last one.
    expect(nextWarAt(offSeason71, new Date("2026-12-10T00:00:00Z"))?.number).toBe(1);
    expect(nextWarAt(offSeason71, new Date("2027-01-07T23:00:00Z"))).toBeUndefined();
  });
});
