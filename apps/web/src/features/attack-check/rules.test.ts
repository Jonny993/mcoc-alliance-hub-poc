import { describe, expect, it } from "vitest";

import {
  byMissing,
  isNight,
  isTimeZone,
  nextReminderText,
  toRemind,
  type CheckedPlayer,
} from "./rules";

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

describe("what a player reads after Not yet", () => {
  const text = (
    askedAt: string,
    rest: { everyHours?: number; endsAt?: string; amPm?: boolean } = {},
  ) =>
    nextReminderText(
      {
        askedAt: at(askedAt).getTime(),
        everyHours: rest.everyHours ?? 4,
        timeZone: "Europe/Rome",
        endsAt: rest.endsAt ? at(rest.endsAt).getTime() : at("23:59").getTime() + 86_400_000,
      },
      at(askedAt).getTime(),
      rest.amPm ?? false,
    );

  it("says when the next reminder comes, in their own time", () => {
    expect(text("14:20")).toBe("we ask again after 19:20");
    expect(text("14:20", { everyHours: 6 })).toBe("we ask again after 21:20");
    expect(text("14:20", { amPm: true })).toBe("we ask again after 7:20 PM");
  });

  it("moves a reminder of the night to the morning", () => {
    expect(text("18:07")).toBe("we ask again after 08:00");
    expect(text("23:50")).toBe("we ask again after 08:00");
  });

  it("promises nothing after the end of the attack, nor a time already gone", () => {
    expect(text("14:20", { endsAt: "16:30" })).toBe("no more reminders");
    const late = { askedAt: at("08:00").getTime(), everyHours: 4, timeZone: null };
    expect(
      nextReminderText({ ...late, endsAt: at("23:00").getTime() }, at("12:30").getTime(), false),
    ).toBe("we ask again every 4 hours");
  });
});

describe("the last call", () => {
  const next = (askedAt: string, endsAt: string, everyHours = 4) =>
    nextReminderText(
      {
        askedAt: at(askedAt).getTime(),
        everyHours,
        timeZone: "Europe/Rome",
        endsAt: at(endsAt).getTime(),
      },
      at(askedAt).getTime(),
      false,
    );

  it("comes two hours before the end when the regular reminder would be later", () => {
    expect(next("14:00", "18:00")).toBe("we ask again after 17:00");
    expect(next("14:00", "19:30", 4)).toBe("we ask again after 18:30");
  });

  it("is left out for who was asked in the half hour before it", () => {
    expect(next("15:45", "18:00")).toBe("no more reminders");
  });

  it("does not ring at night", () => {
    // Two hours before the end it is 23:30 in Rome.
    const askedAt = at("19:00").getTime();
    const endsAt = askedAt + 5.5 * 3_600_000;
    const input = { askedAt, everyHours: 6, timeZone: "Europe/Rome", endsAt };
    expect(nextReminderText(input, askedAt, false)).toBe("no more reminders");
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
