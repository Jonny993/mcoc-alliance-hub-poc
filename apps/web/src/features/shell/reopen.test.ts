import { describe, expect, it } from "vitest";

import { reopensPage } from "./reopen";

const tap = { button: 0, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false };
const war = { pathname: "/mock/war", search: "" };

describe("reopensPage", () => {
  it("is true for a tap on the open page", () => {
    expect(reopensPage(tap, "/mock/war", war)).toBe(true);
    expect(reopensPage(tap, "/mock/war?bg=2", { ...war, search: "?bg=2" })).toBe(true);
  });

  it("is false for another section or another view of the same one", () => {
    expect(reopensPage(tap, "/mock/roster", war)).toBe(false);
    expect(reopensPage(tap, "/mock/war", { ...war, search: "?bg=2" })).toBe(false);
  });

  it("leaves new tab and new window clicks to the browser", () => {
    expect(reopensPage({ ...tap, ctrlKey: true }, "/mock/war", war)).toBe(false);
    expect(reopensPage({ ...tap, metaKey: true }, "/mock/war", war)).toBe(false);
    expect(reopensPage({ ...tap, button: 1 }, "/mock/war", war)).toBe(false);
  });
});
