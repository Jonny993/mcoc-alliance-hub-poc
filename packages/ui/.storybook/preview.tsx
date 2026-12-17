import { withThemeByDataAttribute } from "@storybook/addon-themes";
import type { Preview } from "@storybook/react-vite";

import "./storybook.css";
import { defaultTheme, themes } from "../src/tokens/themes";

/** Toolbar labels without the middle dot, so a theme can be set from the URL (`&globals=theme:Clean Ops Light`). */
const label = (name: string) => name.replace(" · ", " ");

/** Breakpoints used by the designs: phone first. */
const viewports = {
  phone: { name: "Phone (390)", styles: { width: "390px", height: "844px" }, type: "mobile" },
  tablet: { name: "Tablet (834)", styles: { width: "834px", height: "1194px" }, type: "tablet" },
  desktop: {
    name: "Desktop (1440)",
    styles: { width: "1440px", height: "900px" },
    type: "desktop",
  },
} as const;

const preview: Preview = {
  parameters: {
    layout: "padded",
    viewport: { options: viewports },
    backgrounds: { disable: true },
    a11y: { test: "error" },
    controls: { expanded: true },
  },
  initialGlobals: {
    viewport: { value: "phone", isRotated: false },
  },
  decorators: [
    withThemeByDataAttribute({
      themes: Object.fromEntries(themes.map((theme) => [label(theme.name), theme.id])),
      defaultTheme: label(themes.find((theme) => theme.id === defaultTheme)?.name ?? ""),
      attributeName: "data-theme",
      parentSelector: "html",
    }),
  ],
};

export default preview;
