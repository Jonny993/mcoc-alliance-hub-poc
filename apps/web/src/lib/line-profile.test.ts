import { describe, expect, it } from "vitest";

import { lineProfileToUser } from "./line-profile";

describe("lineProfileToUser", () => {
  it("gives each LINE account its own unverified placeholder address", () => {
    expect(lineProfileToUser({ sub: "U123" })).toEqual({
      email: "line-U123@line.invalid",
      emailVerified: false,
    });
  });
});
