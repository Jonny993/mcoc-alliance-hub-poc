import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";

import { Button } from "./button";
import { FormDialog } from "./form-dialog";
import { GlobalMark } from "./global-mark";
import { Input, NativeSelect, Textarea } from "./input";
import { NavTabs } from "./nav-tabs";

const meta = { title: "Forms" } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Fields: Story = {
  render: () => (
    <div className="grid max-w-sm gap-3">
      <Input aria-label="Name" placeholder="Name" />
      <Input aria-label="Disabled" placeholder="Disabled" disabled />
      <Input aria-label="Invalid" defaultValue="Wrong" aria-invalid />
      <Input size="sm" aria-label="Compact" placeholder="Compact (dense tables)" />
      <NativeSelect aria-label="Kind" defaultValue="war">
        <option value="war">War</option>
        <option value="off">Off season</option>
      </NativeSelect>
      <Textarea aria-label="Notes" placeholder="Notes" />
    </div>
  ),
};

export const FormDialogAskingBeforeDiscarding: Story = {
  render: () => {
    const Demo = () => {
      const [open, setOpen] = useState(false);
      return (
        <>
          <Button onClick={() => setOpen(true)}>Open form</Button>
          <FormDialog
            open={open}
            onClose={() => setOpen(false)}
            title="Rename battlegroup"
            description="Type something, then close it: you are asked before it is discarded."
            pending={false}
            onSubmit={(event) => {
              event.preventDefault();
              setOpen(false);
            }}
          >
            <Input aria-label="Name" placeholder="Name" />
          </FormDialog>
        </>
      );
    };
    return <Demo />;
  },
};

export const SectionTabs: Story = {
  render: () => (
    <NavTabs
      label="Admin sections"
      current="season"
      items={[
        { id: "alliance", href: "#alliance", label: "Alliance" },
        { id: "season", href: "#season", label: "War season" },
      ]}
    />
  ),
};

export const GlobalMarks: Story = {
  render: () => (
    <div className="flex items-center gap-3">
      <span>Icon fails to load:</span>
      <GlobalMark src="/missing.png" className="size-6" />
    </div>
  ),
};
