import type { Meta, StoryObj } from "@storybook/react-vite";

import { ChampionCard } from "./champion-card";
import { Chip, ChipCount, ChipDot } from "./chip";
import { SummaryBar } from "./summary-bar";

const meta = { title: "Catalog/Champion card and chips" } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const RosterCards: Story = {
  render: () => (
    <div className="grid grid-cols-3 gap-3">
      <ChampionCard
        name="Mojo"
        championClass="mystic"
        rarity="7★"
        rank="R5"
        ascension="A1"
        subtitle="Mystic · Sig 200"
      />
      <ChampionCard
        name="Jean Grey"
        championClass="mutant"
        rarity="7★"
        rank="R5"
        ascension="A1"
        subtitle="Mutant · Sig 200"
      />
      <ChampionCard
        name="Mojo with prestige"
        championClass="mystic"
        rarity="7★"
        rank="R5"
        subtitle="Sig 200"
        value="40.600"
      />
      <ChampionCard
        name="Photon"
        championClass="cosmic"
        rarity="7★"
        rank="R4"
        ascension="A2"
        subtitle="Cosmic · Sig 120"
      />
      <ChampionCard
        name="Vision"
        championClass="tech"
        rarity="7★"
        rank="R4"
        ascension="A2"
        subtitle="Tech · Sig 80"
      />
      <ChampionCard
        name="Okoye"
        championClass="skill"
        rarity="6★"
        rank="R4"
        subtitle="Skill · Sig 40"
      />
      <ChampionCard
        name="Lizard"
        championClass="science"
        rarity="6★"
        rank="R4"
        subtitle="Science · Sig 20"
      />
    </div>
  ),
};

export const DatabaseCards: Story = {
  render: () => (
    <div className="grid grid-cols-3 gap-3">
      <ChampionCard name="Abomination (Immortal)" championClass="science" rarity="7★" />
      <ChampionCard name="Agatha Harkness" championClass="mystic" rarity="7★" />
      <ChampionCard name="America Chavez" championClass="skill" rarity="6★" />
    </div>
  ),
};

export const FilterChips: Story = {
  render: () => (
    <div className="flex flex-wrap gap-2">
      <Chip selected>All</Chip>
      {(["cosmic", "tech", "mutant", "skill", "science", "mystic"] as const).map((cls) => (
        <Chip key={cls}>
          <ChipDot championClass={cls} />
          {cls[0]!.toUpperCase() + cls.slice(1)}
        </Chip>
      ))}
      <Chip asChild>
        <a href="#members" aria-current="true">
          IlJoo <ChipCount>53</ChipCount>
        </a>
      </Chip>
    </div>
  ),
};

export const PrestigeTotal: Story = {
  render: () => (
    <SummaryBar
      label="Prestige · top 30"
      value="37.230"
      note="4 without data"
      count={55}
      countLabel="Champions"
    />
  ),
};
