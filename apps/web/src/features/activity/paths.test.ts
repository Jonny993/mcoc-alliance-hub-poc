import { describe, expect, it } from "vitest";

import { loggedPage } from "./paths";

describe("loggedPage", () => {
  it("reads alliance sections", () => {
    expect(loggedPage("/xmnd/war")).toEqual({ slug: "xmnd", section: "war" });
    expect(loggedPage("/xmnd/roster?x=1")).toEqual({ slug: "xmnd", section: "roster" });
  });
  it("reads the shared pages", () => {
    expect(loggedPage("/commons/champions")).toEqual({ slug: undefined, section: "champions" });
    expect(loggedPage("/settings")).toEqual({ slug: undefined, section: "settings" });
  });
  it("ignores everything else", () => {
    expect(loggedPage("/")).toBeUndefined();
    expect(loggedPage("/xmnd")).toBeUndefined();
    expect(loggedPage("/xmnd/unknown")).toBeUndefined();
    expect(loggedPage("/api/health")).toBeUndefined();
    expect(loggedPage("/commons/other")).toBeUndefined();
  });
});
