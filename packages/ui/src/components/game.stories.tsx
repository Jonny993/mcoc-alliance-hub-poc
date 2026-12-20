import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";

import { BanChip } from "./ban-chip";
import { Card } from "./card";
import { AscensionBadge, ClassBadge, RankBadge, StarBadge } from "./champion-badges";
import { ChampionPicker, type PickerChampion } from "./champion-picker";
import { ClassIcon } from "./class-icon";
import { ClassBar, championClassOrder } from "./class-bar";
import { ChampionAvatar } from "./champion-avatar";
import { ChampionHint } from "./champion-hint";
import { MapNode } from "./map-node";
import { WarMap, WarMapSlot } from "./war-map";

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
      <AscensionBadge ascension={1} />
      <AscensionBadge ascension={2} />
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

export const WarMapLayout: Story = {
  render: () => {
    const Demo = () => {
      const [selected, setSelected] = useState<number | undefined>(7);
      const filled = new Set([50, 49, 12, 7, 33]);
      return (
        <div className="max-w-[640px]">
          <WarMap
            renderNode={(n) => (
              <WarMapSlot
                number={n}
                selected={selected === n}
                danger={n === 12}
                description={filled.has(n) ? "Champion" : undefined}
                onClick={() => setSelected(n)}
              >
                {filled.has(n) && (
                  <ChampionAvatar
                    name="Hercules"
                    championClass="cosmic"
                    portraitUrl=""
                    imageUrl={null}
                    danger={n === 12}
                    className="size-[clamp(30px,8vw,52px)]"
                  />
                )}
              </WarMapSlot>
            )}
          />
        </div>
      );
    };
    return <Demo />;
  },
};

export const ChampionHints: Story = {
  render: () => (
    <div className="flex gap-3 p-16">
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
        <ChampionAvatar
          name="Hercules"
          championClass="cosmic"
          portraitUrl=""
          imageUrl={null}
          className="size-10"
        />
      </ChampionHint>
      <ChampionHint
        name="Kate Bishop"
        championClass="skill"
        portraitUrl=""
        imageUrl={null}
        stars={7}
        rank={4}
        signature={0}
        ascension={null}
      >
        <ChampionAvatar
          name="Kate Bishop"
          championClass="skill"
          portraitUrl=""
          imageUrl={null}
          className="size-10"
        />
      </ChampionHint>
    </div>
  ),
};
