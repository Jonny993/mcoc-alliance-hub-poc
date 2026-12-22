import { describe, expect, it } from "vitest";

import { lastPage } from "./last-page";

describe("lastPage", () => {
  it("accepts alliance pages with their filters", () => {
    expect(lastPage("/za/war?war=2&bg=3")).toBe("/za/war?war=2&bg=3");
    expect(lastPage("/za/admin/season")).toBe("/za/admin/season");
  });

  it("ignores anything else", () => {
    expect(lastPage(undefined)).toBeUndefined();
    expect(lastPage("//evil.example/war")).toBeUndefined();
    expect(lastPage("https://evil.example")).toBeUndefined();
    expect(lastPage("/za/admin/members.csv")).toBeUndefined();
    expect(lastPage("/commons/champions")).toBeUndefined();
  });
});
