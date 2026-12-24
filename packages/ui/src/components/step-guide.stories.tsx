import type { Meta, StoryObj } from "@storybook/react-vite";
import { EllipsisVertical, PlusSquare, Share } from "lucide-react";

import { StepGuide } from "./step-guide";

const steps = [
  { title: "Open the browser menu", body: "The three dots.", icon: <EllipsisVertical /> },
  { title: "Tap Share", icon: <Share /> },
  { title: "Tap Add to Home Screen", body: "Then confirm with Add.", icon: <PlusSquare /> },
];

const meta = { title: "Step guide", component: StepGuide } satisfies Meta<typeof StepGuide>;
export default meta;
type Story = StoryObj<typeof meta>;

export const List: Story = { args: { steps } };
export const Pages: Story = { args: { steps, layout: "pages", onDone: () => {} } };
