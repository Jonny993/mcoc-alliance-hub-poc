import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { BanChip } from "./ban-chip";
import { AscensionBadge, ClassBadge, RankBadge, StarBadge } from "./champion-badges";
import { ChampionCard } from "./champion-card";
import { ChampionPortrait } from "./champion-portrait";
import { ChampionPicker, matchesName, type PickerChampion } from "./champion-picker";
import { ClassIcon, ClassIconProvider, classIcons } from "./class-icon";
import { ClassBar, championClassOrder } from "./class-bar";
import { ChipDot } from "./chip";
import { MapNode } from "./map-node";
import { ChampionHint } from "./champion-hint";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "./accordion";
import { FormDialog } from "./form-dialog";
import { Input, NativeSelect, Textarea } from "./input";
import { NavTabs } from "./nav-tabs";
import { WarMap, WarMapSlot, breakable, classicWarMap } from "./war-map";

const champions: PickerChampion[] = [
  { id: "1", name: "Mojo", championClass: "mystic" },
  { id: "2", name: "Jean Grey", championClass: "mutant" },
  { id: "3", name: "Photon", championClass: "cosmic" },
  { id: "4", name: "Phoenix", championClass: "cosmic" },
  { id: "5", name: "Thanos", championClass: "cosmic" },
];

describe("badges", () => {
  it("keeps a caption line on every node of a map with names, breaking after _ and -", () => {
    render(
      <>
        <WarMapSlot number={1} caption="Zeta_Alpha" />
        <WarMapSlot number={2} caption="" />
      </>,
    );
    const lines = document.querySelectorAll("[data-node] > span:last-child");
    expect(lines).toHaveLength(2);
    expect(breakable("Zeta_Alpha-9")).toBe("Zeta_\u200bAlpha-\u200b9");
  });

  it("shows class, stars and rank", () => {
    render(
      <>
        <ClassBadge championClass="science" />
        <StarBadge stars={7} />
        <RankBadge rank={5} />
        <AscensionBadge ascension={2} />
      </>,
    );
    expect(screen.getByText("Science")).toBeInTheDocument();
    expect(screen.getByLabelText("7 stars")).toHaveTextContent("7★");
    expect(screen.getByLabelText("Rank 5")).toHaveTextContent("R5");
    expect(screen.getByLabelText("Ascension 2")).toHaveTextContent("A2");
  });
});

describe("ClassIcon", () => {
  it("has a symbol for each of the six classes", () => {
    expect(Object.keys(classIcons).sort()).toEqual([...championClassOrder].sort());
  });

  it("is decorative unless it has a label", () => {
    const { container } = render(<ClassIcon championClass="tech" />);
    expect(container.firstElementChild).toHaveAttribute("aria-hidden", "true");
    render(<ClassIcon championClass="mystic" label="Mystic" />);
    expect(screen.getByRole("img", { name: "Mystic" })).toBeInTheDocument();
  });
});

describe("ClassIcon images", () => {
  it("shows the original icon from the provider and falls back to the symbol on error", () => {
    const { container } = render(
      <ClassIconProvider urls={{ tech: "https://example.test/tech.png" }}>
        <ClassIcon championClass="tech" />
        <ClassIcon championClass="mystic" />
      </ClassIconProvider>,
    );
    const [tech, mystic] = Array.from(container.querySelectorAll("[data-slot=class-icon]"));
    expect(tech).toHaveAttribute("data-source", "image");
    expect(mystic).toHaveAttribute("data-source", "symbol");
    fireEvent.error(tech!.querySelector("img")!);
    expect(tech).toHaveAttribute("data-source", "symbol");
  });
});

describe("class icons in cards and chips", () => {
  it("shows the original class icon on champion cards and filter chips", () => {
    const urls = { science: "https://example.test/science.svg" };
    const { container } = render(
      <ClassIconProvider urls={urls}>
        <ChampionCard name="Ultron" championClass="science" />
        <ChipDot championClass="science" />
      </ClassIconProvider>,
    );
    const card = container.querySelector("[data-slot=champion-card] [data-slot=class-icon]");
    expect(card).toHaveAttribute("data-source", "image");
    const chip = container.querySelector("[data-slot=chip-dot]");
    expect(chip).toHaveAttribute("data-source", "image");
    expect(screen.getByText("Science")).toBeInTheDocument();
  });
});

describe("BanChip", () => {
  it("says the champion is banned", () => {
    render(<BanChip championClass="cosmic">Hercules</BanChip>);
    expect(screen.getByRole("img", { name: "Banned" })).toBeInTheDocument();
    expect(screen.getByText("Hercules")).toBeInTheDocument();
  });
});

describe("MapNode", () => {
  it("labels a default node with its number", () => {
    render(<MapNode number={12} />);
    expect(screen.getByRole("button", { name: "Node 12" })).toHaveTextContent("12");
  });

  it("announces a node assigned to the player", () => {
    render(<MapNode number={7} variant="mine" />);
    expect(screen.getByRole("button", { name: "Node 7, assigned to you" })).toBeInTheDocument();
  });

  it("shows the defender of a fight node", () => {
    render(<MapNode number={7} variant="fight" defender="Attuma" />);
    const node = screen.getByRole("button", { name: "Node 7, Attuma" });
    expect(node).toHaveTextContent("N7");
    expect(node).toHaveTextContent("Attuma");
  });

  it("is clickable and keyboard reachable", async () => {
    const onClick = vi.fn();
    render(<MapNode number={3} onClick={onClick} />);
    await userEvent.tab();
    await userEvent.keyboard("{Enter}");
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

describe("ClassBar", () => {
  it("keeps the fixed class order", () => {
    expect(championClassOrder).toEqual(["cosmic", "tech", "mutant", "skill", "science", "mystic"]);
  });

  it("shows the class, the bar and the count", () => {
    render(<ClassBar championClass="tech" value={201} max={264} />);
    expect(screen.getByRole("progressbar", { name: "Tech" })).toHaveAttribute(
      "aria-valuenow",
      "201",
    );
    expect(screen.getByText("201")).toBeInTheDocument();
  });
});

describe("ChampionPicker", () => {
  it("matches names without case or accents", () => {
    expect(matchesName("Pheonix Éclair", "eclair")).toBe(true);
    expect(matchesName("Mojo", "jean")).toBe(false);
  });

  it("filters by name as the player types", async () => {
    render(<ChampionPicker champions={champions} onSelect={() => undefined} />);
    expect(screen.getByRole("status")).toHaveTextContent("5 champions");
    await userEvent.type(screen.getByRole("searchbox", { name: "Search by name" }), "ph");
    const list = screen.getByRole("list", { name: "Champions" });
    expect(
      within(list)
        .getAllByRole("button")
        .map((b) => b.getAttribute("aria-label")),
    ).toEqual(["Photon", "Phoenix"]);
    expect(screen.getByRole("status")).toHaveTextContent("2 champions");
  });

  it("filters by class and toggles the filter off", async () => {
    render(<ChampionPicker champions={champions} onSelect={() => undefined} />);
    const cosmic = screen.getByRole("button", { name: "Cosmic" });
    await userEvent.click(cosmic);
    expect(cosmic).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("status")).toHaveTextContent("3 champions");
    await userEvent.click(cosmic);
    expect(screen.getByRole("status")).toHaveTextContent("5 champions");
  });

  it("reports the champion that is chosen", async () => {
    const onSelect = vi.fn();
    render(<ChampionPicker champions={champions} onSelect={onSelect} selectedId="2" />);
    expect(screen.getByRole("button", { name: "Jean Grey" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await userEvent.click(screen.getByRole("button", { name: "Mojo" }));
    expect(onSelect).toHaveBeenCalledWith(champions[0]);
  });
});

describe("ChampionPortrait", () => {
  it("falls back to the second source, then to nothing", () => {
    const { container } = render(
      <ChampionPortrait src="/a.webp" fallbackSrc="https://example.test/b.png" />,
    );
    const img = () => container.querySelector("img");
    expect(img()).toHaveAttribute("src", "/a.webp");
    fireEvent.error(img() as HTMLImageElement);
    expect(img()).toHaveAttribute("src", "https://example.test/b.png");
    fireEvent.error(img() as HTMLImageElement);
    expect(img()).toBeNull();
  });
});

describe("ChampionPortrait loading", () => {
  it("covers the initials with a pulse until the image has loaded", () => {
    const { container } = render(<ChampionPortrait src="/slow.webp" />);
    const img = container.querySelector("img") as HTMLImageElement;
    expect(container.querySelector("[data-slot=portrait-loading]")).not.toBeNull();
    expect(img).toHaveClass("opacity-0");
    fireEvent.load(img);
    expect(container.querySelector("[data-slot=portrait-loading]")).toBeNull();
    expect(img).not.toHaveClass("opacity-0");
  });
});

describe("WarMap", () => {
  it("lays out the nodes 1 to 50 exactly once", () => {
    render(<WarMap renderNode={(n) => <WarMapSlot number={n} />} />);
    const numbers = screen
      .getAllByRole("button")
      .map((b) => Number(b.getAttribute("data-node")))
      .sort((a, b) => a - b);
    expect(numbers).toEqual(Array.from({ length: 50 }, (_, i) => i + 1));
    expect(classicWarMap.boss).toEqual([50]);
    expect(screen.getByRole("region", { name: "Step 1" })).toBeInTheDocument();
  });

  it("describes a slot, marks it selected and reports clicks", async () => {
    const onClick = vi.fn();
    render(<WarMapSlot number={5} description="Hulk by Ann" selected danger onClick={onClick} />);
    const slot = screen.getByRole("button", { name: "Node 5, Hulk by Ann" });
    expect(slot).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(slot);
    expect(onClick).toHaveBeenCalled();
    expect(screen.getByText("5")).toHaveClass("text-danger");
  });

  it("keeps the empty circle when the content is false", () => {
    const { container } = render(<WarMapSlot number={9}>{false}</WarMapSlot>);
    expect(container.querySelector("span[aria-hidden]")).not.toBeNull();
  });

  it("shows an empty slot as empty", () => {
    render(<WarMapSlot number={9} />);
    expect(screen.getByRole("button", { name: "Node 9, empty" })).toBeInTheDocument();
  });
});

describe("form fields", () => {
  it("share one look and keep their own props", () => {
    render(
      <>
        <Input aria-label="Name" size="sm" />
        <NativeSelect aria-label="Kind" defaultValue="b">
          <option value="a">A</option>
          <option value="b">B</option>
        </NativeSelect>
        <Textarea aria-label="Notes" />
      </>,
    );
    expect(screen.getByLabelText("Name")).toHaveClass("h-9");
    expect(screen.getByLabelText("Kind")).toHaveValue("b");
    expect(screen.getByLabelText("Notes").tagName).toBe("TEXTAREA");
  });
});

describe("NavTabs", () => {
  it("marks the current section", () => {
    render(
      <NavTabs
        label="Sections"
        current="b"
        items={[
          { id: "a", href: "/a", label: "A" },
          { id: "b", href: "/b", label: "B" },
        ]}
      />,
    );
    expect(screen.getByRole("link", { name: "B" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "A" })).not.toHaveAttribute("aria-current");
  });
});

describe("FormDialog", () => {
  it("asks before discarding what was typed", async () => {
    const onClose = vi.fn();
    render(
      <FormDialog
        open
        onClose={onClose}
        title="Edit"
        description="Edit it"
        pending={false}
        onSubmit={(event) => event.preventDefault()}
      >
        <Input aria-label="Name" />
      </FormDialog>,
    );
    await userEvent.type(screen.getByLabelText("Name"), "x");
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onClose).not.toHaveBeenCalled();
  });
});

describe("Accordion", () => {
  it("opens and closes a card from its header", async () => {
    render(
      <Accordion type="multiple" defaultValue={["a"]}>
        <AccordionItem value="a">
          <AccordionTrigger>First</AccordionTrigger>
          <AccordionContent>First body</AccordionContent>
        </AccordionItem>
        <AccordionItem value="b">
          <AccordionTrigger>Second</AccordionTrigger>
          <AccordionContent>Second body</AccordionContent>
        </AccordionItem>
      </Accordion>,
    );
    expect(screen.getByText("First body")).toBeVisible();
    expect(screen.queryByText("Second body")).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Second" }));
    expect(screen.getByText("Second body")).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "First" }));
    expect(screen.queryByText("First body")).toBeNull();
  });
});

describe("ChampionHint", () => {
  const hint = (
    <ChampionHint
      name="Hercules"
      championClass="cosmic"
      portraitUrl=""
      imageUrl={null}
      stars={7}
      rank={5}
      signature={200}
      ascension={2}
      note="On defense"
    >
      <span>H</span>
    </ChampionHint>
  );

  it("keeps the details open after a click, and closes them with a second click", async () => {
    render(hint);
    expect(screen.queryByText("Sig 200")).toBeNull();
    const trigger = screen.getByRole("button", { name: /Hercules, 7★ rank 5/ });
    await userEvent.click(trigger);
    expect(screen.getByText("Sig 200")).toBeVisible();
    expect(screen.getByText("On defense")).toBeVisible();
    expect(screen.getByLabelText("Ascension 2")).toBeInTheDocument();
    await userEvent.click(trigger);
    expect(screen.queryByText("Sig 200")).toBeNull();
  });
});
