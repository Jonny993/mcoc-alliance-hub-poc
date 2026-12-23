import { describe, expect, it } from "vitest";

import { formatBuildInfo } from "./build-info";

describe("formatBuildInfo", () => {
  const builtAt = "2026-12-23T14:30:00.000Z";

  it("shows branch, short commit and build date", () => {
    expect(formatBuildInfo({ ref: "develop", commit: "58ed08c1234567", builtAt })).toBe(
      "develop · 58ed08c · 23 Dec, 15:30 CET",
    );
  });

  it("says local without a commit", () => {
    expect(formatBuildInfo({ builtAt })).toBe("local · 23 Dec, 15:30 CET");
  });
});
