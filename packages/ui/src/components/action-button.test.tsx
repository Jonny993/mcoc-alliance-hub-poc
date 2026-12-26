import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ActionButton } from "./action-button";

describe("ActionButton", () => {
  it("keeps its label as name when the phone shows the icon alone", () => {
    render(<ActionButton action="remove" label="Delete season" />);
    const button = screen.getByRole("button", { name: "Delete season" });
    expect(screen.getByText("Delete season")).toHaveClass("max-md:sr-only");
    expect(button).toHaveAttribute("title", "Delete season");
  });
});
