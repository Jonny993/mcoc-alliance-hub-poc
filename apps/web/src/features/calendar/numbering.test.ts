import { describe, expect, it } from "vitest";

import { nextWars, warNumber } from "./numbering";

const at = (iso: string) => new Date(iso);
const sunday = { number: 6, opensAt: at("2026-12-27T21:00:00Z") };
const wednesday = { number: 7, opensAt: at("2026-12-30T21:00:00Z") };
const base = { followed: true, plays: true, currentOpened: false };

describe("warNumber", () => {
  it("takes the larger of the calendar and the one after the last war", () => {
    expect(warNumber(undefined, 6)).toBe(6);
    expect(warNumber(5, 6)).toBe(6);
    expect(warNumber(9, 6)).toBe(10);
    expect(warNumber(undefined)).toBe(1);
    expect(warNumber(3)).toBe(4);
  });
});

describe("nextWars", () => {
  it("proposes the calendar number when the season has no war", () => {
    const result = nextWars({ ...base, lastNumber: undefined, current: sunday, next: wednesday });
    expect(result.byHand).toBe(6);
    expect(result.automatic).toEqual({ kind: "opens", number: 7, at: wednesday.opensAt });
  });

  it("does not reuse the number of the war already opened", () => {
    const result = nextWars({
      ...base,
      lastNumber: 6,
      current: sunday,
      currentOpened: true,
      next: wednesday,
    });
    expect(result.byHand).toBe(7);
  });

  it("keeps ahead of a season typed ahead of the calendar", () => {
    const result = nextWars({ ...base, lastNumber: 9, current: sunday, next: wednesday });
    expect(result.byHand).toBe(10);
    expect(result.automatic).toMatchObject({ kind: "opens", number: 10 });
  });

  it("says when no war is left in the period", () => {
    const result = nextWars({ ...base, lastNumber: 12, current: sunday, next: undefined });
    expect(result.automatic).toEqual({ kind: "none-left" });
  });

  it("does not promise a war to an alliance that does not play this kind", () => {
    const result = nextWars({
      ...base,
      plays: false,
      lastNumber: 5,
      current: sunday,
      next: wednesday,
    });
    expect(result.automatic).toEqual({ kind: "not-played" });
    expect(result.byHand).toBe(6);
  });

  it("falls back to the last war plus one when the calendar does not follow the season", () => {
    const result = nextWars({
      lastNumber: 3,
      current: undefined,
      currentOpened: false,
      next: undefined,
      followed: false,
      plays: true,
    });
    expect(result).toEqual({ byHand: 4, automatic: undefined });
  });
});
