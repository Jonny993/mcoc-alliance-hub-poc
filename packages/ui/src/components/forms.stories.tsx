import { Send } from "lucide-react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "./accordion";
import { Button } from "./button";
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogForm,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./dialog";
import { FormDialog } from "./form-dialog";
import { GlobalMark } from "./global-mark";
import { DayTimeField, DurationField } from "./duration-field";
import { Input, NativeSelect, Textarea } from "./input";
import { NavTabs } from "./nav-tabs";
import { SwitchRow } from "./switch";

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

export const TimeFields: Story = {
  render: function Render() {
    const [duration, setDuration] = useState({ days: 1, hours: 6, minutes: 38 });
    const [when, setWhen] = useState({ day: "2026-12-28", time: "21:30" });
    return (
      <div className="grid max-w-sm gap-4">
        <DurationField value={duration} onChange={setDuration} />
        <DayTimeField
          days={[
            { value: "2026-12-27", label: "Sat 27 Dec" },
            { value: "2026-12-28", label: "Sun 28 Dec" },
          ]}
          {...when}
          onChange={setWhen}
        />
      </div>
    );
  },
};

export const Switches: Story = {
  render: () => (
    <div className="divide-line max-w-md divide-y">
      <SwitchRow
        title="Attack plan"
        description="An officer shares the plan of your battlegroup."
        defaultChecked
      />
      <SwitchRow title="Join requests" />
      <SwitchRow
        title="This device"
        description="Even when the app is closed."
        action={
          <Button size="icon" aria-label="Send a test">
            <Send aria-hidden />
          </Button>
        }
        defaultChecked
      />
      <SwitchRow title="Not available" disabled />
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

export const AccordionCards: Story = {
  render: () => (
    <Accordion type="multiple" defaultValue={["a", "b"]} className="flex max-w-md flex-col gap-2">
      <AccordionItem value="a">
        <AccordionTrigger>Healthy Disposition</AccordionTrigger>
        <AccordionContent>The Defender rotates between Stun, Slow and Heal Block.</AccordionContent>
      </AccordionItem>
      <AccordionItem value="b">
        <AccordionTrigger>Combat Déjà vu (Intensify)</AccordionTrigger>
        <AccordionContent>
          Whenever the Attacker lands the same Basic Attack twice…
        </AccordionContent>
      </AccordionItem>
      <AccordionItem value="c">
        <AccordionTrigger>Closed by default</AccordionTrigger>
        <AccordionContent>Hidden until opened.</AccordionContent>
      </AccordionItem>
    </Accordion>
  ),
};

export const DialogWithLongContent: Story = {
  render: () => (
    <Dialog>
      <DialogTrigger asChild>
        <Button>Edit players</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogForm onSubmit={(event) => event.preventDefault()}>
          <DialogHeader>
            <DialogTitle>Edit players</DialogTitle>
            <DialogDescription>Only the list scrolls.</DialogDescription>
          </DialogHeader>
          <DialogBody>
            {Array.from({ length: 30 }, (_, index) => (
              <Input key={index} aria-label={`Player ${index + 1}`} />
            ))}
          </DialogBody>
          <DialogFooter>
            <Button type="submit" variant="primary">
              Save
            </Button>
            <DialogClose asChild>
              <Button>Cancel</Button>
            </DialogClose>
          </DialogFooter>
        </DialogForm>
      </DialogContent>
    </Dialog>
  ),
};
