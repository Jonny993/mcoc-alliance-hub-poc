import { describe, expect, it } from "vitest";

import { sectionHref, toSlug } from "./slug";

describe("toSlug", () => {
  it("drops symbols, accents and case", () => {
    expect(toSlug("XMN·D")).toBe("xmnd");
    expect(toSlug("É_t 1")).toBe("et1");
    expect(toSlug("★·★")).toBe("");
  });
});

describe("sectionHref", () => {
  it("puts alliance sections under the slug", () => {
    expect(sectionHref("za", "/war")).toBe("/za/war");
    expect(sectionHref("za", "/admin/season")).toBe("/za/admin/season");
  });

  it("leaves general pages alone and asks to choose when there is no alliance", () => {
    expect(sectionHref("za", "/commons/champions")).toBe("/commons/champions");
    expect(sectionHref(undefined, "/war")).toBe("/dashboard");
  });
});
