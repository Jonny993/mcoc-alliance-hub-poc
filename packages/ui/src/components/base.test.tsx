import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { useState } from "react";

import { Badge } from "./badge";
import { Card } from "./card";
import { Chip, ChipPending } from "./chip";
import { Icon, iconNames } from "./icon";
import { Input, SearchField } from "./input";
import { ListRow } from "./list-row";
import { Notice } from "./notice";
import { ProgressBar } from "./progress-bar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select";
import { StatTile } from "./stat-tile";
import { SegmentedControl, Tabs, TabsContent, TabsList, TabsTrigger } from "./tabs";

describe("Icon", () => {
  it("is hidden from screen readers next to a label", () => {
    const { container } = render(<Icon name="map" />);
    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  it("is announced when it has a label", () => {
    render(<Icon name="ban" label="Banned" />);
    expect(screen.getByRole("img", { name: "Banned" })).toBeInTheDocument();
  });

  it("covers the 17 design system names", () => {
    expect(iconNames).toHaveLength(17);
  });
});

describe("Input and SearchField", () => {
  it("accepts typing", async () => {
    render(<Input aria-label="Name" />);
    await userEvent.type(screen.getByRole("textbox", { name: "Name" }), "Xawhi");
    expect(screen.getByRole("textbox", { name: "Name" })).toHaveValue("Xawhi");
  });

  it("names the search field after its placeholder", async () => {
    const onChange = vi.fn();
    render(<SearchField placeholder="Search in roster" onChange={onChange} />);
    const field = screen.getByRole("searchbox", { name: "Search in roster" });
    await userEvent.type(field, "ho");
    expect(onChange).toHaveBeenCalledTimes(2);
  });
});

describe("Badge", () => {
  it("marks a problem in the danger tone", () => {
    render(<Badge tone="danger">Disabled</Badge>);
    expect(screen.getByText("Disabled")).toHaveClass("text-danger", "border-danger");
  });
});

describe("Select", () => {
  it("picks a value with the keyboard", async () => {
    const onValueChange = vi.fn();
    render(
      <Select defaultValue="1" onValueChange={onValueChange}>
        <SelectTrigger aria-label="War">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="1">War 1</SelectItem>
          <SelectItem value="2">War 2</SelectItem>
        </SelectContent>
      </Select>,
    );
    const trigger = screen.getByRole("combobox", { name: "War" });
    expect(trigger).toHaveTextContent("War 1");
    await userEvent.click(trigger);
    await userEvent.click(await screen.findByRole("option", { name: "War 2" }));
    expect(onValueChange).toHaveBeenCalledWith("2");
  });
});

describe("SegmentedControl", () => {
  function Demo() {
    const [value, setValue] = useState("bg1");
    return (
      <SegmentedControl
        label="Battlegroup"
        value={value}
        onValueChange={setValue}
        items={[
          { value: "bg1", label: "BG1", hint: "50/50" },
          { value: "bg2", label: "BG2", hint: "12/50" },
        ]}
      />
    );
  }

  it("selects one item at a time and moves with arrow keys", async () => {
    render(<Demo />);
    expect(screen.getByRole("tablist", { name: "Battlegroup" })).toBeInTheDocument();
    const bg1 = screen.getByRole("tab", { name: /BG1/ });
    expect(bg1).toHaveAttribute("aria-selected", "true");
    bg1.focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(screen.getByRole("tab", { name: /BG2/ })).toHaveAttribute("aria-selected", "true");
    expect(bg1).toHaveAttribute("aria-selected", "false");
  });
});

describe("Tabs", () => {
  it("shows the panel of the active tab", async () => {
    render(
      <Tabs defaultValue="a">
        <TabsList aria-label="Views">
          <TabsTrigger value="a">Members</TabsTrigger>
          <TabsTrigger value="b">Invites</TabsTrigger>
        </TabsList>
        <TabsContent value="a">Member list</TabsContent>
        <TabsContent value="b">Invite list</TabsContent>
      </Tabs>,
    );
    expect(screen.getByText("Member list")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("tab", { name: "Invites" }));
    expect(screen.getByText("Invite list")).toBeInTheDocument();
    expect(screen.queryByText("Member list")).not.toBeInTheDocument();
  });
});

describe("Card, StatTile and ListRow", () => {
  it("renders a titled section", () => {
    render(<Card title="In your alliance">13 members</Card>);
    expect(screen.getByRole("region", { name: "In your alliance" })).toBeInTheDocument();
  });

  it("renders a stat with its hint", () => {
    render(<StatTile label="Members" value="20 / 30" hint="10 slots free" />);
    expect(screen.getByText("Members")).toBeInTheDocument();
    expect(screen.getByText("20 / 30")).toBeInTheDocument();
    expect(screen.getByText("10 slots free")).toBeInTheDocument();
  });

  it("renders a list row with meta and trailing content", () => {
    render(
      <ul>
        <ListRow
          title="Xawhi"
          meta={<span>79 champions</span>}
          trailing={<button>Manage</button>}
        />
      </ul>,
    );
    expect(screen.getByRole("listitem")).toHaveTextContent("Xawhi");
    expect(screen.getByText("79 champions")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Manage" })).toBeInTheDocument();
  });
});

describe("ProgressBar", () => {
  it("exposes its value", () => {
    render(<ProgressBar label="BG1" value={7} max={10} />);
    const bar = screen.getByRole("progressbar", { name: "BG1" });
    expect(bar).toHaveAttribute("aria-valuenow", "7");
    expect(bar).toHaveAttribute("aria-valuemax", "10");
    expect(bar.firstElementChild).toHaveStyle({ width: "70%" });
  });

  it("clamps out-of-range values and uses the class colour", () => {
    render(<ProgressBar label="Tech" value={20} max={10} championClass="tech" />);
    const bar = screen.getByRole("progressbar", { name: "Tech" });
    expect(bar).toHaveAttribute("aria-valuenow", "10");
    expect(bar.firstElementChild).toHaveAttribute(
      "style",
      expect.stringContaining("var(--class-tech)"),
    );
    expect(bar.firstElementChild).toHaveStyle({ width: "100%" });
  });
});

describe("ChipPending", () => {
  it("says the chip is loading and which state it is going to", () => {
    render(
      <Chip>
        7★
        <ChipPending selected />
      </Chip>,
    );
    expect(screen.getByRole("status")).toHaveAttribute("data-pending", "on");
    expect(screen.getByRole("status")).toHaveTextContent("Loading");
  });
});

describe("Notice", () => {
  it("shows its text, red for a problem", () => {
    render(
      <Notice tone="danger" role="alert">
        Something is missing.
      </Notice>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Something is missing.");
    expect(screen.getByRole("alert")).toHaveClass("text-danger");
  });
});
