import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { Button } from "./button";

describe("Button", () => {
  it("renders a button that does not submit forms by default", () => {
    render(<Button>Edit roster</Button>);
    const button = screen.getByRole("button", { name: "Edit roster" });
    expect(button).toHaveAttribute("type", "button");
    expect(button).toHaveAttribute("data-slot", "button");
  });

  it("applies the variant classes", () => {
    render(<Button variant="primary">Invite</Button>);
    expect(screen.getByRole("button")).toHaveClass("bg-accent", "text-on-accent");
  });

  it("calls onClick when pressed", async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Save plan</Button>);
    await userEvent.click(screen.getByRole("button"));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("does not fire when disabled", async () => {
    const onClick = vi.fn();
    render(
      <Button disabled onClick={onClick}>
        Save plan
      </Button>,
    );
    await userEvent.click(screen.getByRole("button"));
    expect(onClick).not.toHaveBeenCalled();
  });

  it("keeps its label in place while busy", () => {
    render(<Button loading>Save plan</Button>);
    const button = screen.getByRole("button", { name: /Save plan/ });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("aria-busy", "true");
    expect(screen.getByText("Save plan")).toHaveClass("opacity-0");
  });

  it("renders its child with button styles when asChild is set", () => {
    render(
      <Button asChild variant="ghost">
        <a href="/champions">Champions</a>
      </Button>,
    );
    const link = screen.getByRole("link", { name: "Champions" });
    expect(link).toHaveClass("text-accent-ink");
    expect(link).not.toHaveAttribute("type");
  });
});
