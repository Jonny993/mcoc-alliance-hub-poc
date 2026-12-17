import type { Meta, StoryObj } from "@storybook/react-vite";
import { Plus } from "lucide-react";

import { Button } from "./button";

const meta = {
  title: "Actions/Button",
  component: Button,
  args: { children: "Edit roster" },
  argTypes: {
    variant: { control: "inline-radio", options: ["primary", "secondary", "ghost", "danger"] },
    size: { control: "inline-radio", options: ["sm", "md", "lg", "icon"] },
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Secondary: Story = {};

export const Primary: Story = {
  args: {
    variant: "primary",
    children: (
      <>
        <Plus aria-hidden /> Invite
      </>
    ),
  },
};

export const Ghost: Story = { args: { variant: "ghost", children: "← Champions" } };

export const Danger: Story = { args: { variant: "danger", children: "Remove member" } };

export const Disabled: Story = {
  args: { variant: "primary", disabled: true, children: "Save plan" },
};

export const Sizes: Story = {
  render: (args) => (
    <div className="flex flex-wrap items-center gap-3">
      <Button {...args} size="sm">
        Manage
      </Button>
      <Button {...args} size="md">
        Edit roster
      </Button>
      <Button {...args} size="lg">
        Save plan
      </Button>
      <Button {...args} size="icon" aria-label="Add">
        <Plus aria-hidden />
      </Button>
    </div>
  ),
};

export const AllVariants: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      <Button variant="primary">
        <Plus aria-hidden /> Invite
      </Button>
      <Button>Edit roster</Button>
      <Button variant="ghost">← Champions</Button>
      <Button variant="danger">Remove member</Button>
    </div>
  ),
};
