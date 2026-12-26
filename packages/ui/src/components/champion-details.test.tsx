import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  ChampionDetails,
  DetailsNote,
  DetailsPills,
  DetailsPrestige,
  DetailsRelics,
  DetailsFocus,
  DetailsKitBlocks,
  DetailsToggle,
  DetailsHits,
  DetailsRotation,
  DetailsStats,
  DetailsSynergies,
  DetailsTiles,
  type DetailsSectionSpec,
} from "./champion-details";

const scrollTo = vi.fn();
beforeEach(() => {
  scrollTo.mockClear();
  Element.prototype.scrollTo = scrollTo as unknown as typeof Element.prototype.scrollTo;
});

function details(sections: DetailsSectionSpec[]) {
  return render(
    <ChampionDetails
      championClass="mystic"
      title={<h2>Doctor Strange</h2>}
      description={<p>Mystic · up to 7★</p>}
      hero={<div>portrait</div>}
      facts={<div>tiles</div>}
      sections={sections}
      footer={<footer>previous and next</footer>}
    />,
  );
}

describe("ChampionDetails", () => {
  it("shows the header, the facts, the sections and the footer", () => {
    details([
      { id: "abilities", title: "Abilities", content: <p>Stun</p> },
      { id: "tags", title: "Tags", content: <p>Defenders</p> },
    ]);
    expect(screen.getByRole("heading", { name: "Doctor Strange" })).toBeInTheDocument();
    expect(screen.getByText("portrait")).toBeInTheDocument();
    expect(screen.getByText("tiles")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Abilities" })).toBeInTheDocument();
    expect(screen.getByText("previous and next")).toBeInTheDocument();
  });

  it("leaves out sections without content, and their chips", () => {
    details([
      { id: "prestige", title: "Prestige", content: null },
      { id: "usage", title: "How to use", content: false },
      { id: "abilities", title: "Abilities", content: <p>Stun</p> },
      { id: "tags", title: "Tags", content: <p>Defenders</p> },
    ]);
    expect(screen.queryByText("Prestige")).not.toBeInTheDocument();
    expect(screen.queryByText("How to use")).not.toBeInTheDocument();
    const nav = screen.getByRole("navigation", { name: "Sections" });
    expect(nav.querySelectorAll("button")).toHaveLength(2);
  });

  it("shows no chips when there is a single section", () => {
    details([{ id: "tags", title: "Tags", content: <p>Defenders</p> }]);
    expect(screen.queryByRole("navigation", { name: "Sections" })).not.toBeInTheDocument();
  });

  it("jumps to a section when its chip is tapped and marks it current", () => {
    details([
      { id: "abilities", title: "Abilities", content: <p>Stun</p> },
      { id: "tags", title: "Tags", content: <p>Defenders</p> },
    ]);
    const chip = screen.getByRole("button", { name: "Tags" });
    expect(screen.getByRole("button", { name: "Abilities" })).toHaveAttribute(
      "aria-current",
      "true",
    );
    fireEvent.click(chip);
    expect(scrollTo).toHaveBeenCalledTimes(1);
    expect(chip).toHaveAttribute("aria-current", "true");
  });
});

describe("DetailsPills", () => {
  it("lists the items and renders nothing when empty", () => {
    const { container, rerender } = render(
      <DetailsPills label="Tags" items={["Flying", "Hero"]} />,
    );
    expect(screen.getByRole("list", { name: "Tags" }).children).toHaveLength(2);
    rerender(<DetailsPills items={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe("DetailsNote", () => {
  it("splits paragraphs from bullet lines", () => {
    render(<DetailsNote title="On attack" text={"Plain line.\n* First\n* Second"} />);
    expect(screen.getByText("On attack")).toBeInTheDocument();
    expect(screen.getByText("Plain line.")).toBeInTheDocument();
    expect(screen.getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      "First",
      "Second",
    ]);
  });

  it("indents nested bullets", () => {
    render(<DetailsNote text={"* Rotate:\n** Cyan heals.\n** Orange hits."} />);
    expect(screen.getByText("Rotate:").className).toContain("ml-5");
    expect(screen.getByText("Cyan heals.").className).toContain("ml-9");
  });

  it("renders nothing for empty text", () => {
    const { container } = render(<DetailsNote text="  " />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe("DetailsStats and DetailsRelics", () => {
  it("shows each stat with its value and rank", () => {
    render(
      <DetailsStats
        stats={[
          { label: "Attack", value: 10657, rank: 71, fill: 0.8, tone: "mid" },
          { label: "Towers rating", value: 35, fill: 0.9, tone: "good", badge: "+35" },
        ]}
      />,
    );
    expect(screen.getByText("10,657")).toBeInTheDocument();
    expect(screen.getByText("#71")).toBeInTheDocument();
    expect(screen.getByText("+35")).toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: "Attack" })).toBeInTheDocument();
  });

  it("shows each relic with the icons of what to take, the best pick first", () => {
    render(
      <DetailsRelics
        relics={[
          {
            name: "Gambit Battlecast",
            type: "Battlecast",
            innate: null,
            abilities: [
              { name: "High Stakes", description: "Does a thing.", iconUrl: "/a.svg" },
              { name: "Other", description: "Not picked.", iconUrl: "/b.svg" },
            ],
            attributes: [{ name: "Crit Up", description: "+1%", iconUrl: "/c.svg" }],
            picks: ["High Stakes", "Crit Up"],
          },
          {
            name: "Tough Relic",
            type: "Statcast",
            abilities: [
              { name: "First", description: "", iconUrl: "/d.svg" },
              { name: "Second", description: "", iconUrl: "/e.svg" },
            ],
            attributes: [],
          },
        ]}
      />,
    );
    expect(screen.getByText("Best")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "High Stakes: show what it does" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Crit Up: show what it does" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Other/ })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "First: show what it does" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Second: show what it does" })).toBeInTheDocument();
    expect(screen.queryByText("Does a thing.")).not.toBeInTheDocument();
  });

  it("opens what an icon does when it is tapped, and closes it on a second tap", async () => {
    const user = userEvent.setup();
    render(
      <DetailsRelics
        relics={[
          {
            name: "Tough Relic",
            type: "Statcast",
            abilities: [
              { name: "Block Proficiency", description: "+10% Block.", iconUrl: "/a.svg" },
            ],
            attributes: [],
          },
        ]}
      />,
    );
    const icon = screen.getByRole("button", { name: "Block Proficiency: show what it does" });
    await user.click(icon);
    expect(await screen.findByText("+10% Block.")).toBeInTheDocument();
    await user.click(icon);
    expect(screen.queryByText("+10% Block.")).not.toBeInTheDocument();
  });

  it("renders nothing without data", () => {
    const { container } = render(<DetailsRelics relics={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe("DetailsSynergies", () => {
  it("shows the name, the partners and one line per champion", () => {
    render(
      <DetailsSynergies
        synergies={[
          {
            name: "True North",
            description: "Northstar: A.\nIceman: B.",
            partners: [{ name: "Iceman" }],
          },
        ]}
      />,
    );
    expect(screen.getByText("True North")).toBeInTheDocument();
    expect(screen.getByText("Northstar: A.")).toBeInTheDocument();
    expect(screen.getByText("Iceman: B.")).toBeInTheDocument();
  });

  it("renders nothing without synergies", () => {
    const { container } = render(<DetailsSynergies synergies={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe("DetailsTiles and DetailsFocus", () => {
  it("opens a tile that has an explanation", () => {
    render(
      <DetailsTiles
        items={[{ name: "Poison", description: "Deals damage over time." }, { name: "Stun" }]}
      />,
    );
    expect(screen.getByText("Stun")).toBeInTheDocument();
    expect(screen.getByText("Deals damage over time.")).toBeInTheDocument();
  });

  it("lists the stat focus per side", () => {
    render(
      <DetailsFocus
        rows={[
          { label: "Attack", value: "Special Damage" },
          { label: "Defense", value: "Block Penetration" },
        ]}
      />,
    );
    expect(screen.getByText("Special Damage")).toBeInTheDocument();
    expect(screen.getByText("Defense")).toBeInTheDocument();
  });
});

describe("DetailsRotation and DetailsHits", () => {
  it("shows steps with the moves as chips and the sub-points", () => {
    render(
      <DetailsRotation
        blocks={[
          {
            heading: "General Rotation",
            steps: [
              { text: "{Special 2} to activate Toxic Aura.", bullets: [] },
              { text: "Pick one:", bullets: ["{H} then {Special 1}"] },
            ],
          },
        ]}
      />,
    );
    expect(screen.getByText("General Rotation")).toBeInTheDocument();
    expect(screen.getByText("Special 2").tagName).toBe("KBD");
    expect(screen.getByText("Pick one:")).toBeInTheDocument();
    expect(screen.getByText("H").tagName).toBe("KBD");
  });

  it("describes each hit as contact or projectile, physical or energy", () => {
    render(
      <DetailsHits
        attacks={[
          { label: "M1", hits: ["CP", "PE"] },
          { label: "L1", hits: [] },
        ]}
      />,
    );
    expect(screen.getByRole("img", { name: "Contact physical" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Projectile energy" })).toBeInTheDocument();
    expect(screen.getByText("L1")).toBeInTheDocument();
  });
});

describe("kit tiles, blocks and toggle", () => {
  it("opens a tile to its glossary, the kit text and a synergy", () => {
    render(
      <DetailsTiles
        items={[
          {
            name: "Critical Hits",
            badge: "Passive",
            description: "Crits do not happen.",
            sources: [{ title: "Molecular Duplication", lines: ["Gain 20% Crit Resistance."] }],
          },
          {
            name: "Poison",
            synergy: { name: "The Worthy", partners: ["Thor"], description: "Thor: Shock." },
          },
        ]}
      />,
    );
    expect(screen.getByText("Passive")).toBeInTheDocument();
    expect(screen.getByText("Crits do not happen.")).toBeInTheDocument();
    expect(screen.getByText("Molecular Duplication")).toBeInTheDocument();
    expect(screen.getByText("Gain 20% Crit Resistance.")).toBeInTheDocument();
    expect(screen.getByText("Synergy with Thor")).toBeInTheDocument();
  });

  it("lists the kit text block by block", () => {
    render(
      <DetailsKitBlocks
        blocks={[{ title: "Signature Ability - Mach", content: ["Faster.", "Much faster."] }]}
      />,
    );
    expect(screen.getByText("Signature Ability - Mach")).toBeInTheDocument();
    expect(screen.getByText("Much faster.")).toBeInTheDocument();
  });

  it("switches between two views", () => {
    const onChange = vi.fn();
    render(
      <DetailsToggle
        value="summary"
        onChange={onChange}
        options={[
          { id: "summary", label: "Summary" },
          { id: "detail", label: "Detail" },
        ]}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Detail" }));
    expect(onChange).toHaveBeenCalledWith("detail");
  });
});

describe("DetailsPrestige", () => {
  const values = (base: number, max: number) => Array.from({ length: max + 1 }, (_, i) => base + i);
  const entries = [
    { stars: 7, rank: 5, ascension: 0, values: values(30000, 200) },
    { stars: 7, rank: 5, ascension: 1, values: values(32000, 200) },
    { stars: 7, rank: 4, ascension: 0, values: values(25000, 200) },
    { stars: 6, rank: 5, ascension: 0, values: values(20000, 200) },
  ];

  it("starts on the best rarity, rank and ascension at the top signature", () => {
    render(<DetailsPrestige entries={entries} />);
    expect(screen.getByTestId("prestige-value")).toHaveTextContent("32,200");
    expect(screen.getByRole("button", { name: "7★" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "R5" })).toHaveAttribute("aria-pressed", "true");
  });

  it("follows the selectors and the signature slider", async () => {
    const user = userEvent.setup();
    render(<DetailsPrestige entries={entries} />);
    await user.click(screen.getByRole("button", { name: "R4" }));
    expect(screen.getByTestId("prestige-value")).toHaveTextContent("25,200");
    fireEvent.change(screen.getByRole("slider", { name: "Signature level" }), {
      target: { value: "100" },
    });
    expect(screen.getByTestId("prestige-value")).toHaveTextContent("25,100");
    await user.click(screen.getByRole("button", { name: "6★" }));
    expect(screen.getByTestId("prestige-value")).toHaveTextContent("20,100");
  });

  it("lists signature 0, 100 and 200 and renders nothing without data", () => {
    const { container, rerender } = render(<DetailsPrestige entries={entries} />);
    const rows = screen.getAllByRole("listitem").map((row) => row.textContent);
    expect(rows).toEqual(["Signature 032,000", "Signature 10032,100", "Signature 20032,200"]);
    rerender(<DetailsPrestige entries={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});
