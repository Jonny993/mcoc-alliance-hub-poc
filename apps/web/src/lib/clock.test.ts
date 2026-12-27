import { describe, expect, it } from "vitest";

import { formatTime, prefersAmPm } from "./clock";

describe("prefersAmPm", () => {
  it("follows the first language of the browser", () => {
    expect(prefersAmPm("en-US,en;q=0.9,it;q=0.8")).toBe(true);
    expect(prefersAmPm("it-IT,it;q=0.9,en-US;q=0.8")).toBe(false);
    expect(prefersAmPm("en-GB")).toBe(false);
  });

  it("uses 24 hours when the language is missing or unknown", () => {
    expect(prefersAmPm(null)).toBe(false);
    expect(prefersAmPm("*")).toBe(false);
  });
});

describe("formatTime", () => {
  it("writes the same moment both ways, in the time zone of the reader", () => {
    const at = new Date("2026-12-27T18:22:00Z");
    expect(formatTime(at, "Europe/Rome", false)).toBe("19:22");
    expect(formatTime(at, "Europe/Rome", true)).toBe("7:22 PM");
    expect(formatTime(at, "America/New_York", true)).toBe("1:22 PM");
  });

  it("writes midnight and noon", () => {
    expect(formatTime(new Date("2026-12-27T00:05:00Z"), "UTC", false)).toBe("00:05");
    expect(formatTime(new Date("2026-12-27T12:00:00Z"), "UTC", true)).toBe("12:00 PM");
  });
});
