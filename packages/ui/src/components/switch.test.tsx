import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { SwitchRow } from "./switch";

describe("SwitchRow", () => {
  it("is named by its title, described by its text and toggled from its words", async () => {
    const onCheckedChange = vi.fn();
    render(
      <SwitchRow
        title="Attack plan"
        description="Sent by an officer."
        checked
        onCheckedChange={onCheckedChange}
      />,
    );
    const field = screen.getByRole("switch", { name: "Attack plan" });
    expect(field).toBeChecked();
    expect(field).toHaveAccessibleDescription("Sent by an officer.");
    await userEvent.click(screen.getByText("Attack plan"));
    expect(onCheckedChange).toHaveBeenCalledWith(false);
  });

  it("keeps its action apart from the switch", async () => {
    const onCheckedChange = vi.fn();
    const onClick = vi.fn();
    render(
      <SwitchRow
        title="This device"
        action={<button onClick={onClick}>Send a test</button>}
        checked
        onCheckedChange={onCheckedChange}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Send a test" }));
    expect(onClick).toHaveBeenCalledOnce();
    expect(onCheckedChange).not.toHaveBeenCalled();
  });
});
