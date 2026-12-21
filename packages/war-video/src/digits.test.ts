import { describe, expect, it } from "vitest";

import { parseNodeNumber } from "./digits";

describe("parseNodeNumber", () => {
  it("accepts node numbers 1 to 50", () => {
    expect(parseNodeNumber("7")).toBe(7);
    expect(parseNodeNumber(" 42\n")).toBe(42);
    expect(parseNodeNumber("50")).toBe(50);
  });

  it("rejects anything else", () => {
    expect(parseNodeNumber("")).toBeNull();
    expect(parseNodeNumber("0")).toBeNull();
    expect(parseNodeNumber("51")).toBeNull();
    expect(parseNodeNumber("123")).toBeNull();
  });
});
