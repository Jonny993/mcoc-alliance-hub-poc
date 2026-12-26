import type { Meta, StoryObj } from "@storybook/react-vite";

import {
  ChampionDetails,
  DetailsNote,
  DetailsPills,
  DetailsRelics,
  DetailsStats,
  DetailsSubheading,
} from "./champion-details";
import { StatTile } from "./stat-tile";

const meta = { title: "Catalog/Champion details" } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const hero = (
  <div className="rounded-card border-line bg-surface-2 text-fg-muted flex aspect-[16/10] items-center justify-center border md:aspect-square">
    Portrait
  </div>
);

const facts = (
  <div className="grid grid-cols-2 gap-2">
    <StatTile label="Max rarity" value="7★" />
    <StatTile label="Ascension" value="Yes" />
  </div>
);

/** Tall frame, like the dialog it normally sits in. */
function Frame({ children }: { children: React.ReactNode }) {
  return (
    <div className="border-line bg-surface flex h-[640px] max-w-3xl flex-col overflow-hidden border">
      {children}
    </div>
  );
}

const sections = [
  {
    id: "usage",
    title: "How to use",
    content: (
      <div className="flex flex-col gap-3">
        <DetailsNote text="A short description of what the kit does." />
        <DetailsNote title="On attack" text={"* Rotates through three effects.\n* Ramps up."} />
        <DetailsNote title="On defense" text="* Generates Power on its own." />
      </div>
    ),
  },
  {
    id: "abilities",
    title: "Abilities",
    content: (
      <div className="flex flex-col gap-2">
        <DetailsPills items={["Control: Denial"]} tone="accent" />
        <DetailsPills items={["Bleed", "Fury", "Heal Block", "Nullify", "Stun", "Wither"]} />
      </div>
    ),
  },
  {
    id: "defences",
    title: "Immunities",
    content: (
      <div className="flex flex-col gap-2">
        <DetailsPills items={["Coldsnap"]} tone="success" />
        <DetailsSubheading>Resistances</DetailsSubheading>
        <DetailsPills items={["Energy"]} />
      </div>
    ),
  },
  {
    id: "tags",
    title: "Tags",
    content: <DetailsPills tone="muted" items={["Defenders", "Flying"]} />,
  },
];

export const Default: Story = {
  render: () => (
    <Frame>
      <ChampionDetails
        championClass="mystic"
        title={<h2 className="heading text-[22px] leading-7 font-bold">Doctor Strange</h2>}
        description={<p className="text-small text-fg-muted">Mystic · up to 7★ · Hero</p>}
        hero={hero}
        facts={facts}
        sections={sections}
        footer={<div className="border-line border-t p-3">Previous · Next</div>}
      />
    </Frame>
  ),
};

/** Sections without content, and their chips, are left out. */
export const OnlyTags: Story = {
  render: () => (
    <Frame>
      <ChampionDetails
        championClass="science"
        title={<h2 className="heading text-[22px] leading-7 font-bold">Hulk</h2>}
        hero={hero}
        sections={[sections[3]!, { id: "relics", title: "Relics", content: null }]}
      />
    </Frame>
  ),
};

/** Base stats with bars against the best champion and the rank. */
export const Stats: Story = {
  render: () => (
    <div className="max-w-md p-4">
      <DetailsStats
        championClass="mutant"
        stats={[
          { label: "Attack", value: 10657, rank: 71, total: 339, max: 20000 },
          { label: "Health", value: 136082, rank: 131, total: 339, max: 250000 },
          { label: "Physical resist", value: 240, rank: 21, total: 32, max: 700 },
        ]}
      />
    </div>
  ),
};

/** The best relic open, the alternatives closed. */
export const Relics: Story = {
  render: () => (
    <div className="max-w-md p-4">
      <DetailsRelics
        relics={[
          {
            name: "Gambit Battlecast",
            type: "Battlecast",
            striker: "Gambit: The final hit grants a Physical Resistance Passive for 8s.",
            innate: { name: "Innate", description: "Does something on its own." },
            abilities: [{ name: "High Stakes Game", description: "A pick for this champion." }],
            attributes: [
              { name: "Crit Resist Up", description: "+[8 - 16]% Critical Resistance." },
            ],
            picks: ["High Stakes Game", "Crit Resist Up"],
          },
          {
            name: "Tough Science Relic of Finesse",
            type: "Statcast",
            abilities: [],
            attributes: [],
          },
        ]}
      />
    </div>
  ),
};
