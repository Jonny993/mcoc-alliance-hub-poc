// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "./accordion";

afterEach(cleanup);

describe("AccordionTrigger", () => {
  it("shows its action whether the item is open or closed, and the arrow still toggles", async () => {
    render(
      <Accordion type="single" collapsible>
        <AccordionItem value="a">
          <AccordionTrigger action={<button type="button">Show me</button>}>Topic</AccordionTrigger>
          <AccordionContent>Body</AccordionContent>
        </AccordionItem>
      </Accordion>,
    );
    expect(screen.getByRole("button", { name: "Show me" })).toBeDefined();
    expect(screen.queryByText("Body")).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Topic" }));
    expect(screen.getByText("Body")).toBeDefined();
    expect(screen.getByRole("button", { name: "Show me" })).toBeDefined();
  });
});
