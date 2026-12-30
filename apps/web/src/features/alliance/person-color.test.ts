import { describe, expect, it } from "vitest";

import { personColor } from "./person-color";

describe("personColor", () => {
  it("is the same for the same account", () => {
    expect(personColor("user-1")).toBe(personColor("user-1"));
  });

  it("is always one of the palette colors", () => {
    expect(personColor("anybody")).toMatch(/^var\(--class-/);
  });
});
