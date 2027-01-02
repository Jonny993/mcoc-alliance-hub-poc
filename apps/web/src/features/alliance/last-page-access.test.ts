import { describe, expect, it } from "vitest";

import { mayReopen } from "./last-page-access";

const mine = [
  { slug: "xmnd", role: "member" as const },
  { slug: "za", role: "officer" as const },
];

describe("mayReopen", () => {
  it("reopens an ordinary page of an alliance that is theirs", () => {
    expect(mayReopen("/xmnd/war", mine)).toBe(true);
    expect(mayReopen("/xmnd/roster?member=3", mine)).toBe(true);
  });

  it("does not send a member back to a page for officers", () => {
    expect(mayReopen("/xmnd/members", mine)).toBe(false);
    expect(mayReopen("/xmnd/season", mine)).toBe(false);
    expect(mayReopen("/za/members", mine)).toBe(true);
  });

  it("does not reopen an alliance they left or never had", () => {
    expect(mayReopen("/gone/war", mine)).toBe(false);
  });
});
