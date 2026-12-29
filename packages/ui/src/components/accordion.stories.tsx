import type { Meta, StoryObj } from "@storybook/react-vite";
import { Compass } from "lucide-react";

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "./accordion";
import { Button } from "./button";

const meta: Meta = { title: "Layout/Accordion" };

export default meta;

export const WithAction: StoryObj = {
  render: () => (
    <Accordion type="multiple" defaultValue={["war"]} className="flex flex-col gap-3">
      <AccordionItem value="war">
        <AccordionTrigger
          action={
            <Button size="sm">
              <Compass aria-hidden /> Show me
            </Button>
          }
        >
          War
        </AccordionTrigger>
        <AccordionContent>Tap a node for the defender and the attacker.</AccordionContent>
      </AccordionItem>
      <AccordionItem value="roster">
        <AccordionTrigger>Roster</AccordionTrigger>
        <AccordionContent>No action in this header.</AccordionContent>
      </AccordionItem>
    </Accordion>
  ),
};
