import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Button } from "./button";
import { Loader, Skeleton, Spinner } from "./loader";
import { Logo, logoVariants } from "./logo";

describe("Logo", () => {
  it.each(logoVariants)("draws the %s variant using only theme tokens", (variant) => {
    const { container } = render(<Logo variant={variant} />);
    const svg = container.querySelector("svg");
    expect(svg).toHaveAttribute("data-variant", variant);
    expect(svg).toHaveAttribute("aria-hidden", "true");
    const colours = [...container.querySelectorAll("[fill],[stroke]")].flatMap((node) => [
      node.getAttribute("fill"),
      node.getAttribute("stroke"),
    ]);
    for (const colour of colours.filter(Boolean)) {
      expect(colour === "none" || colour?.startsWith("var(--")).toBe(true);
    }
  });

  it("is announced when it has a label and animated on request", () => {
    render(<Logo label="MCOC Alliance HUB" animated />);
    expect(screen.getByRole("img", { name: "MCOC Alliance HUB" })).toHaveAttribute(
      "data-animated",
      "true",
    );
  });
});

describe("Loader, Spinner and Skeleton", () => {
  it("announces the loader as a status with its caption", () => {
    render(<Loader label="Loading roster" variant="shield" />);
    expect(screen.getByRole("status")).toHaveTextContent("Loading roster");
  });

  it("names the spinner", () => {
    render(<Spinner label="Saving" />);
    expect(screen.getByRole("status")).toHaveTextContent("Saving");
  });

  it("hides the skeleton from screen readers", () => {
    const { container } = render(<Skeleton className="h-4" />);
    expect(container.firstChild).toHaveAttribute("aria-hidden", "true");
  });

  it("disables a loading button and marks it busy", () => {
    render(<Button loading>Save</Button>);
    const button = screen.getByRole("button", { name: /Save/ });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("aria-busy", "true");
  });
});
