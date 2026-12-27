import { describe, expect, it } from "vitest";

import { byMissing, isNight, isTimeZone, toRemind, type CheckedPlayer } from "./rules";

const at = (time: string) => new Date(`2026-12-27T${time}:00Z`);

describe("the night of a player", () => {
  it("goes from 23:00 to 08:00 of their own time", () => {
    expect(isNight("Europe/Rome", at("21:59"))).toBe(false);
    expect(isNight("Europe/Rome", at("22:00"))).toBe(true);
    expect(isNight("Europe/Rome", at("06:59"))).toBe(true);
    expect(isNight("Europe/Rome", at("07:00"))).toBe(false);
  });

  it("differs between players at the same moment", () => {
    expect(isNight("America/New_York", at("23:30"))).toBe(false);
    expect(isNight("Asia/Tokyo", at("23:30"))).toBe(false);
    expect(isNight("Asia/Tokyo", at("15:00"))).toBe(true);
  });

  it("falls back to the default for a missing or unknown time zone", () => {
    expect(isTimeZone("Mars/Base")).toBe(false);
    expect(isNight("Mars/Base", at("22:30"))).toBe(true);
    expect(isNight(null, at("12:00"))).toBe(false);
  });
});

describe("the players of a battlegroup", () => {
  const player = (name: string, rest: Partial<CheckedPlayer> = {}): CheckedPlayer => ({
    memberId: 1,
    name,
    joined: null,
    unreachable: null,
    ...rest,
  });

  it("shows who is missing first", () => {
    const players = [
      player("Ann", { joined: true }),
      player("Zoe"),
      player("Bob", { joined: false }),
    ];
    expect(players.sort(byMissing).map(({ name }) => name)).toEqual(["Bob", "Zoe", "Ann"]);
  });

  it("reminds only who is missing and can be reached", () => {
    const players = [
      player("Ann", { joined: true }),
      player("Bob", { joined: false }),
      player("Cid", { unreachable: "no-account" }),
      player("Dan", { unreachable: "off" }),
      player("Eve"),
    ];
    expect(toRemind(players).map(({ name }) => name)).toEqual(["Bob", "Eve"]);
  });
});
