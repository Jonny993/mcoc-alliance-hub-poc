import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ChampionCard, championInitials } from "./champion-card";
import { Chip, ChipCount, ChipDot } from "./chip";

describe("ChampionCard", () => {
  it("shows the name, the class and the tags", () => {
    render(
      <ChampionCard name="Jean Grey" championClass="mutant" rarity="7★" rank="R5" ascension="A1" />,
    );
    expect(screen.getByRole("heading", { name: "Jean Grey" })).toBeInTheDocument();
    expect(screen.getByText("Mutant")).toBeInTheDocument();
    expect(screen.getByText("7★")).toBeInTheDocument();
    expect(screen.getByText("A1")).toBeInTheDocument();
    expect(screen.getByRole("article")).toHaveAttribute("data-class", "mutant");
  });

  it("shows the portrait and keeps the initials behind it", () => {
    const { container } = render(
      <ChampionCard
        name="Photon"
        championClass="cosmic"
        imageUrl="https://example.test/photon.png"
      />,
    );
    const img = container.querySelector("img");
    expect(img).toHaveAttribute("src", "https://example.test/photon.png");
    expect(img).toHaveAttribute("alt", "");
    expect(screen.getByText("P")).toBeInTheDocument();
  });

  it("uses the subtitle when given", () => {
    render(<ChampionCard name="Photon" championClass="cosmic" subtitle="Cosmic · Sig 120" />);
    expect(screen.getByText("Cosmic · Sig 120")).toBeInTheDocument();
  });

  it.each([
    ["Jean Grey", "JG"],
    ["Captain America (WWII)", "CA"],
    ["Spider-Man", "SM"],
    ["Okoye", "O"],
  ])("initials of %s are %s", (name, initials) => {
    expect(championInitials(name)).toBe(initials);
  });
});

describe("Chip", () => {
  it("is a toggle button", () => {
    render(<Chip selected>7★</Chip>);
    expect(screen.getByRole("button", { name: "7★" })).toHaveAttribute("aria-pressed", "true");
  });

  it("styles a link with asChild", () => {
    render(
      <Chip asChild>
        <a href="?class=cosmic" aria-current="true">
          <ChipDot championClass="cosmic" />
          Cosmic
          <ChipCount>66</ChipCount>
        </a>
      </Chip>,
    );
    const link = screen.getByRole("link", { name: /Cosmic/ });
    expect(link).toHaveAttribute("data-slot", "chip");
    expect(link).toHaveClass("rounded-pill");
  });
});

describe("Dialog", () => {
  it("is a labelled modal that closes with its button", async () => {
    const { Dialog, DialogContent, DialogTitle } = await import("./dialog");
    const userEvent = (await import("@testing-library/user-event")).default;
    const { useState } = await import("react");
    function Demo() {
      const [open, setOpen] = useState(true);
      return (
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent aria-describedby={undefined}>
            <DialogTitle>Angela</DialogTitle>
          </DialogContent>
        </Dialog>
      );
    }
    render(<Demo />);
    expect(screen.getByRole("dialog", { name: "Angela" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("renders the side variant", async () => {
    const { Dialog, DialogContent, DialogTitle } = await import("./dialog");
    render(
      <Dialog open>
        <DialogContent variant="side" aria-describedby={undefined}>
          <DialogTitle>Node 50</DialogTitle>
        </DialogContent>
      </Dialog>,
    );
    expect(screen.getByRole("dialog", { name: "Node 50" }).className).toContain("md:right-0");
  });
});
