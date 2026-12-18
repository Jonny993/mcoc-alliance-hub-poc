import { describe, expect, it } from "vitest";

import { parseWarParams, warHref } from "./params";

describe("war params", () => {
  it("reads plan, battlegroup and node", () => {
    expect(parseWarParams({ plan: "3", bg: "2", node: "50" })).toEqual({
      plan: 3,
      bg: 2,
      node: 50,
    });
  });

  it("falls back to BG1 and ignores invalid values", () => {
    expect(parseWarParams({ plan: "x", bg: "9", node: "77" })).toEqual({
      plan: undefined,
      bg: 1,
      node: undefined,
    });
  });

  it("builds links", () => {
    expect(warHref({ plan: 3, bg: 1 })).toBe("/war?plan=3");
    expect(warHref({ plan: 3, bg: 2, node: 7 })).toBe("/war?plan=3&bg=2&node=7");
    expect(warHref({})).toBe("/war");
  });
});
