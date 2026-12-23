import tokens from "./tokens.json" with { type: "json" };

export type ThemeId =
  "cosmic-dark" | "cosmic-light" | "command-dark" | "command-light" | "clean-light" | "clean-dark";

export interface Theme {
  id: ThemeId;
  name: string;
}

/** The six selectable themes, in the design system's order. The first is the default. */
export const themes = tokens.color.themes as Theme[];

export const defaultTheme: ThemeId = "cosmic-dark";

export function isThemeId(value: unknown): value is ThemeId {
  return typeof value === "string" && themes.some((theme) => theme.id === value);
}
