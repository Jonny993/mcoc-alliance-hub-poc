import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";

import { BanChip } from "./ban-chip";
import { Card } from "./card";
import { ClassBadge, RankBadge, StarBadge } from "./champion-badges";
import { ChampionPicker, type PickerChampion } from "./champion-picker";
import { ClassIcon, ClassIconProvider } from "./class-icon";
import { ClassBar, championClassOrder } from "./class-bar";
import { MapNode } from "./map-node";

const meta = { title: "Game" } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Badges: Story = {
  render: () => (
    <div className="flex flex-wrap gap-2">
      {championClassOrder.map((c) => (
        <ClassBadge key={c} championClass={c} />
      ))}
      <StarBadge stars={7} />
      <StarBadge stars={6} />
      <RankBadge rank={5} />
      <RankBadge rank={3} />
    </div>
  ),
};

export const ClassIcons: Story = {
  render: () => (
    <div className="flex flex-wrap gap-3">
      {championClassOrder.map((c) => (
        <ClassIcon key={c} championClass={c} size={22} label={c} />
      ))}
    </div>
  ),
};

const demoImage =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><circle cx="20" cy="20" r="18" fill="#7c3aed"/><text x="20" y="26" font-size="16" text-anchor="middle" fill="white">IMG</text></svg>',
  );

/** With a URL from the provider the image replaces the symbol; Tech here has no URL and keeps the fallback. */
export const ClassIconsFromImages: Story = {
  render: () => (
    <ClassIconProvider
      urls={{ cosmic: demoImage, mystic: demoImage, mutant: "https://invalid.test/x.png" }}
    >
      <div className="flex flex-wrap gap-3">
        {championClassOrder.map((c) => (
          <ClassIcon key={c} championClass={c} size={22} label={c} />
        ))}
      </div>
    </ClassIconProvider>
  ),
};

export const Bans: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-overline text-fg-muted">All battlegroups</span>
      <BanChip championClass="cosmic">Hercules</BanChip>
      <BanChip championClass="skill">Kate Bishop</BanChip>
      <BanChip championClass="mutant">Onslaught</BanChip>
    </div>
  ),
};

export const WarMapNodes: Story = {
  render: () => (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <span className="text-overline text-fg-muted w-[88px] flex-none">Boss</span>
        <MapNode number={50} variant="boss" />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-overline text-fg-muted w-[88px] flex-none">Step 1</span>
        {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
          <MapNode key={n} number={n} variant={n === 7 ? "mine" : "default"} />
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <MapNode number={7} variant="fight" defender="Attuma" />
        <MapNode number={16} variant="fight" defender="Lizard" />
      </div>
    </div>
  ),
};

export const ClassDistribution: Story = {
  render: () => {
    const counts = { cosmic: 238, tech: 201, mutant: 264, skill: 189, science: 215, mystic: 238 };
    return (
      <Card title="Class distribution" className="max-w-md">
        <div className="grid gap-2">
          {championClassOrder.map((c) => (
            <ClassBar key={c} championClass={c} value={counts[c]} max={264} />
          ))}
        </div>
      </Card>
    );
  },
};

const sample: PickerChampion[] = [
  ["Mojo", "mystic"],
  ["Jean Grey", "mutant"],
  ["Photon", "cosmic"],
  ["Vision", "tech"],
  ["Okoye", "skill"],
  ["Hercules", "cosmic"],
  ["Phoenix", "cosmic"],
  ["Onslaught", "mutant"],
  ["Kate Bishop", "skill"],
  ["Attuma", "science"],
  ["Doctor Strange", "mystic"],
  ["Iron Man", "tech"],
].map(([name, championClass], i) => ({
  id: String(i),
  name: name as string,
  championClass: championClass as PickerChampion["championClass"],
}));

function Picker() {
  const [selected, setSelected] = useState<string>();
  return (
    <ChampionPicker champions={sample} selectedId={selected} onSelect={(c) => setSelected(c.id)} />
  );
}
export const Picking: Story = { name: "Champion picker", render: () => <Picker /> };
