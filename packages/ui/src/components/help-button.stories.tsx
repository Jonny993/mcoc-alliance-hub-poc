import type { Meta, StoryObj } from "@storybook/react-vite";

import { HelpButton } from "./help-button";

const meta = {
  title: "Actions/HelpButton",
  component: HelpButton,
  args: { href: "/guide?topic=roster" },
} satisfies Meta<typeof HelpButton>;

export default meta;

export const Default: StoryObj<typeof meta> = {};
