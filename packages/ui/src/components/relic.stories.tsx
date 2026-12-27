import type { Meta, StoryObj } from "@storybook/react-vite";

import { RelicCard } from "./relic-card";
import { EffectList, RelicGrowth, RelicRanks } from "./relic-details";

const meta = { title: "Catalog/Relics" } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

/** Without art the card shows a gem. */
export const Cards: Story = {
  render: () => (
    <div className="grid max-w-xl grid-cols-2 gap-3 md:grid-cols-3">
      <RelicCard
        name="Example Science Relic of Finesse"
        championClass="science"
        type="Statcast"
        rarity="5–7★"
        prestige="3,400"
        champions={27}
        stats={[{ name: "Block" }, { name: "Crit rate" }]}
      />
      <RelicCard name="Example Battlecast" championClass="mystic" type="Battlecast" champions={3} />
      <RelicCard
        name="Open to all"
        championClass={null}
        type="Statcast"
        rarity="1★"
        champions={1}
      />
    </div>
  ),
};

export const Growth: Story = {
  render: () => (
    <div className="max-w-xl">
      <RelicGrowth
        signatureBonus={Array.from({ length: 201 }, (_, level) => level * 0.25)}
        stats={[
          {
            name: "Armor",
            role: "Main stat",
            values: [
              { side: "Attacker", min: 10, max: 20 },
              { side: "Defender", min: 20, max: 30 },
            ],
          },
        ]}
      />
    </div>
  ),
};

export const Ranks: Story = {
  render: () => (
    <div className="max-w-xl">
      <RelicRanks
        championClass="cosmic"
        ranks={[
          { stars: 6, rank: 4, value: 2000 },
          { stars: 6, rank: 5, value: 2500 },
          { stars: 7, rank: 1, value: null },
        ]}
      />
    </div>
  ),
};

export const Effects: Story = {
  render: () => (
    <div className="max-w-xl">
      <EffectList
        championClass="mutant"
        effects={[
          { name: "First ability", description: "What it does, in full.", note: "9 of 12 pick it" },
          { name: "Second ability", description: "What this one does." },
        ]}
      />
    </div>
  ),
};
