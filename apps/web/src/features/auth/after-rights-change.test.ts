import { describe, expect, it } from "vitest";

import { pageAfterRightsChange } from "./after-rights-change";

describe("pageAfterRightsChange", () => {
  it("leaves the pages of the Admin group for where the alliance opens", () => {
    expect(pageAfterRightsChange("/xmnd/members")).toBe("/xmnd");
    expect(pageAfterRightsChange("/xmnd/season")).toBe("/xmnd");
    expect(pageAfterRightsChange("/xmnd/stats")).toBe("/xmnd");
    expect(pageAfterRightsChange("/xmnd/admin")).toBe("/xmnd");
  });

  it("leaves the hub pages for the home", () => {
    expect(pageAfterRightsChange("/commons/game-settings")).toBe("/");
    expect(pageAfterRightsChange("/activity")).toBe("/");
  });

  it("stays on the other pages", () => {
    expect(pageAfterRightsChange("/xmnd/roster")).toBeNull();
    expect(pageAfterRightsChange("/xmnd/war")).toBeNull();
    expect(pageAfterRightsChange("/settings")).toBeNull();
  });
});
