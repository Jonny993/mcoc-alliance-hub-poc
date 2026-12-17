// @vitest-environment node
import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { renderTokensCss, withVariableFaces, type Tokens } from "./render";
import { defaultTheme, isThemeId, themes } from "./themes";
import tokens from "./tokens.json" with { type: "json" };

describe("tokens.css", () => {
  it("is in sync with tokens.json (run `pnpm --filter @mcoc/ui tokens`)", () => {
    const committed = readFileSync(new URL("../styles/tokens.css", import.meta.url), "utf8");
    expect(committed).toBe(renderTokensCss(tokens as Tokens));
  });

  it("makes the first theme the default on :root", () => {
    expect(renderTokensCss(tokens as Tokens)).toContain(':root,\n[data-theme="cosmic-dark"] {');
  });
});

describe("themes", () => {
  it("lists the six themes with Cosmic Arena dark first", () => {
    expect(themes.map((theme) => theme.id)).toEqual([
      "cosmic-dark",
      "cosmic-light",
      "command-dark",
      "command-light",
      "clean-light",
      "clean-dark",
    ]);
    expect(themes[0]?.id).toBe(defaultTheme);
  });

  it("recognises theme ids", () => {
    expect(isThemeId("clean-dark")).toBe(true);
    expect(isThemeId("neon")).toBe(false);
    expect(isThemeId(undefined)).toBe(false);
  });
});

describe("withVariableFaces", () => {
  it("puts the self-hosted variable face before each known family", () => {
    expect(withVariableFaces('"Oxanium", system-ui')).toBe(
      '"Oxanium Variable", "Oxanium", system-ui',
    );
  });
});
