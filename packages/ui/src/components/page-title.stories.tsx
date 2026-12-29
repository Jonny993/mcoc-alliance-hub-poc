import type { Meta, StoryObj } from "@storybook/react-vite";

import { HelpButton } from "./help-button";
import { PageTitle } from "./page-title";

const meta = {
  title: "Layout/PageTitle",
  component: PageTitle,
  args: { children: "War plan" },
} satisfies Meta<typeof PageTitle>;

export default meta;

export const Default: StoryObj<typeof meta> = {};

export const WithHelp: StoryObj<typeof meta> = {
  args: { help: <HelpButton href="/guide?topic=war" /> },
};
