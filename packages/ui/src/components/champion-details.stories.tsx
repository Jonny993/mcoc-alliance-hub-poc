import type { Meta, StoryObj } from "@storybook/react-vite";

import {
  ChampionDetails,
  DetailsNote,
  DetailsFocus,
  DetailsKitBlocks,
  DetailsHits,
  DetailsRotation,
  DetailsPills,
  DetailsPrestige,
  DetailsRelics,
  DetailsStats,
  DetailsSubheading,
  DetailsTiles,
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
          { label: "Attack", value: 10657, rank: 71, fill: 0.72, tone: "mid" },
          { label: "Health", value: 136082, rank: 131, fill: 0.6, tone: "low" },
          { label: "Crit rate", value: 822, rank: 300, fill: 0.1, tone: "bad" },
          { label: "Energy resist", value: 688, rank: 4, fill: 0.95, tone: "top" },
          { label: "Towers rating", value: 35, fill: 0.88, tone: "good", badge: "+35" },
        ]}
      />
    </div>
  ),
};

/** The relics as a row: the art and the icons of what to take. */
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

/** Abilities as tiles; the ones with an explanation open across the row. */
export const Tiles: Story = {
  render: () => (
    <div className="max-w-md p-4">
      <DetailsTiles
        items={[
          { name: "Poison", description: "Deals Direct Damage and reduces Regeneration Rate." },
          { name: "Unblockable" },
          { name: "Stun" },
        ]}
      />
    </div>
  ),
};

/** Stat focus rows. */
export const Focus: Story = {
  render: () => (
    <div className="max-w-md p-4">
      <DetailsFocus
        rows={[
          { label: "Attack", value: "Critical Rating" },
          { label: "Defense", value: "Block Penetration" },
        ]}
      />
    </div>
  ),
};

/** A rotation with moves as chips. */
export const Rotation: Story = {
  render: () => (
    <div className="max-w-md p-4">
      <DetailsRotation
        blocks={[
          {
            heading: "General Rotation",
            steps: [
              { text: "Strike the opponent to build 2 bars of power.", bullets: [] },
              { text: "{Special 2} to activate Toxic Aura.", bullets: [] },
              { text: "Do one of these:", bullets: ["{H} then {Special 1}", "{M}{L} into block"] },
            ],
          },
        ]}
      />
    </div>
  ),
};

/** Hits of the basic attacks. */
export const Hits: Story = {
  render: () => (
    <div className="max-w-md p-4">
      <DetailsHits
        attacks={[
          { label: "M1", hits: ["CP", "CP"] },
          { label: "L1", hits: ["CE"] },
          { label: "L2", hits: ["PE", "PE"] },
          { label: "L3", hits: ["CP"] },
          { label: "L4", hits: [] },
          { label: "M2", hits: ["CP"] },
          { label: "H", hits: ["PP"] },
        ]}
      />
    </div>
  ),
};

/** Tiles that open to the glossary, the kit text they come from, or a synergy. */
export const KitTiles: Story = {
  render: () => (
    <div className="max-w-md p-4">
      <DetailsTiles
        items={[
          {
            name: "Critical Hits",
            badge: "Passive",
            description: "The glossary text of the effect.",
            sources: [
              {
                title: "Molecular Duplication - Always Active",
                lines: ["Gain 20% Crit Resistance."],
              },
            ],
          },
          { name: "Armor Break", badge: "Active" },
          {
            name: "Poison",
            synergy: { name: "The Worthy", partners: ["Thor"], description: "Thor: Shock." },
          },
        ]}
      />
    </div>
  ),
};

/** The whole kit text. */
export const KitBlocks: Story = {
  render: () => (
    <div className="max-w-xl p-4">
      <DetailsKitBlocks
        blocks={[
          {
            title: "Molecular Duplication",
            content: ["Gain 20% Crit Resistance.", "Second line."],
          },
          { title: "Signature Ability - Breaker of Wills", content: ["Forms last longer."] },
        ]}
      />
    </div>
  ),
};

const prestigeValues = (base: number) => Array.from({ length: 201 }, (_, i) => base + i * 50);

/** Made-up numbers: the real ones come from the database. */
export const Prestige: Story = {
  render: () => (
    <Frame>
      <ChampionDetails
        championClass="cosmic"
        title={<h2>Champion</h2>}
        sections={[
          {
            id: "prestige",
            title: "Prestige",
            content: (
              <DetailsPrestige
                entries={[
                  { stars: 7, rank: 6, ascension: 0, values: prestigeValues(40000) },
                  { stars: 7, rank: 6, ascension: 1, values: prestigeValues(43000) },
                  { stars: 7, rank: 5, ascension: 0, values: prestigeValues(30000) },
                  { stars: 7, rank: 5, ascension: 1, values: prestigeValues(32000) },
                  { stars: 6, rank: 5, ascension: 0, values: prestigeValues(20000) },
                ]}
              />
            ),
          },
        ]}
      />
    </Frame>
  ),
};
