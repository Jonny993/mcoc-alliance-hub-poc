import { describe, expect, it } from "vitest";

import { safeNext } from "./safe-next";

describe("safeNext", () => {
  it("keeps paths inside the app", () => {
    expect(safeNext("/invite/abc")).toBe("/invite/abc");
    expect(safeNext("/admin?x=1")).toBe("/admin?x=1");
  });

  it("falls back for anything that could leave the app", () => {
    for (const value of [
      "https://evil.example",
      "//evil.example",
      "/\\evil",
      "evil",
      "",
      undefined,
      null,
    ]) {
      expect(safeNext(value)).toBe("/");
    }
  });

  it("uses the first value of a repeated parameter", () => {
    expect(safeNext(["/a", "/b"])).toBe("/a");
  });
});
