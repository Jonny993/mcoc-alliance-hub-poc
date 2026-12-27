import { describe, expect, it } from "vitest";

import { slugInPath } from "./open-alliance";

const alliances = [{ slug: "abc", name: "[ABC] Abc", role: "member" as const }];

describe("slugInPath", () => {
  it("reads the alliance of an alliance page", () => {
    expect(slugInPath(alliances, "/abc/war")).toBe("abc");
    expect(slugInPath(alliances, "/abc")).toBe("abc");
  });

  it("says nothing on a shared page or for an alliance of somebody else", () => {
    expect(slugInPath(alliances, "/commons/champions")).toBeUndefined();
    expect(slugInPath(alliances, "/settings")).toBeUndefined();
    expect(slugInPath(alliances, "/xyz/war")).toBeUndefined();
  });
});
