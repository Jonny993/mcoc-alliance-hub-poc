import { describe, expect, it } from "vitest";

import { failedProvider, signInErrorPath } from "./sign-in-trouble";

describe("signInErrorPath", () => {
  it("names the method and keeps where to go next", () => {
    expect(signInErrorPath("line", "/")).toBe("/login?provider=line");
    expect(signInErrorPath("line", "/invite/abc")).toBe(
      "/login?provider=line&next=%2Finvite%2Fabc",
    );
  });
});

describe("failedProvider", () => {
  it("accepts only methods we offer", () => {
    expect(failedProvider("line")).toBe("line");
    expect(failedProvider(["google"])).toBe("google");
    expect(failedProvider("evil")).toBeNull();
    expect(failedProvider(undefined)).toBeNull();
  });
});
