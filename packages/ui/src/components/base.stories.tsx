import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";

import { Avatar } from "./avatar";
import { Badge } from "./badge";
import { Button } from "./button";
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

const meta = { title: "Base" } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Icons: Story = {
  name: "Icon set",
  render: () => (
    <ul className="text-fg grid grid-cols-4 gap-4">
      {iconNames.map((name) => (
        <li key={name} className="flex flex-col items-center gap-1">
          <Icon name={name} />
          <span className="text-caption text-fg-muted">{name}</span>
        </li>
      ))}
    </ul>
  ),
};

export const Fields: Story = {
  render: () => (
    <div className="flex max-w-sm flex-col gap-3">
      <SearchField placeholder="Search in roster" />
      <Input aria-label="In-game name" placeholder="In-game name" />
      <Input aria-label="Telegram name" defaultValue="@xawhi" />
      <Input aria-label="Email" aria-invalid defaultValue="not-an-email" />
      <Input aria-label="Locked" disabled defaultValue="Disabled" />
    </div>
  ),
};

export const WarSelector: Story = {
  render: () => (
    <Select defaultValue="1">
      <SelectTrigger aria-label="War">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="1">War 1</SelectItem>
        <SelectItem value="2">War 2</SelectItem>
        <SelectItem value="3">War 3</SelectItem>
      </SelectContent>
    </Select>
  ),
};

function Segmented() {
  const [bg, setBg] = useState("bg1");
  const [view, setView] = useState("m");
  return (
    <div className="flex max-w-md flex-col gap-3">
      <SegmentedControl
        label="Battlegroup"
        value={bg}
        onValueChange={setBg}
        items={[
          { value: "bg1", label: "BG1", hint: "50/50" },
          { value: "bg2", label: "BG2", hint: "50/50" },
          { value: "bg3", label: "BG3", hint: "0/50" },
        ]}
      />
      <SegmentedControl
        fit
        label="Members view"
        value={view}
        onValueChange={setView}
        items={[
          { value: "m", label: "Members 20" },
          { value: "i", label: "Invites 1" },
        ]}
      />
    </div>
  );
}
export const SegmentedControls: Story = { render: () => <Segmented /> };

export const TabsWithPanels: Story = {
  render: () => (
    <Tabs defaultValue="roster" className="max-w-md">
      <TabsList aria-label="Sections">
        <TabsTrigger value="roster">Roster</TabsTrigger>
        <TabsTrigger value="stats">Stats</TabsTrigger>
        <TabsTrigger value="relics">Relics</TabsTrigger>
      </TabsList>
      <TabsContent value="roster" className="text-fg py-3">
        Roster panel
      </TabsContent>
      <TabsContent value="stats" className="text-fg py-3">
        Stats panel
      </TabsContent>
      <TabsContent value="relics" className="text-fg py-3">
        Relics panel
      </TabsContent>
    </Tabs>
  ),
};

export const CardsAndStats: Story = {
  render: () => (
    <div className="flex max-w-xl flex-col gap-3">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        <StatTile label="Members" value="20 / 30" hint="10 slots free" />
        <StatTile label="Planners" value="3 / 3 BG" hint="All covered" />
        <StatTile label="To link" value="1" hint="No account yet" />
      </div>
      <Card title="BG players">
        <div className="flex flex-col gap-3">
          <ProgressBar label="BG1" value={10} max={10} />
          <ProgressBar label="BG2" value={6} max={10} />
          <ProgressBar label="BG3" value={3} max={10} />
        </div>
      </Card>
    </div>
  ),
};

export const MemberRows: Story = {
  render: () => (
    <ul className="max-w-xl">
      <ListRow
        leading={<Avatar name="Xawhi" />}
        title="Xawhi"
        meta={
          <>
            <Badge tone="outline">Leader</Badge>
            <Badge>BG1</Badge>
            <Badge tone="accent">Planner BG1–3</Badge>
            <Badge tone="danger">Disabled</Badge>
            <span>79 champions</span>
          </>
        }
        trailing={<Icon name="chevron" />}
      />
      <ListRow
        leading={<Avatar name="EasyAsdrubale" />}
        title="EasyAsdrubale"
        meta={
          <>
            <Badge tone="outline">Officer</Badge>
            <Badge>BG1</Badge>
            <span>51 champions</span>
          </>
        }
        trailing={
          <>
            <Button size="sm">Edit roster</Button>
            <Button size="sm" variant="primary">
              Manage
            </Button>
          </>
        }
      />
    </ul>
  ),
};

export const PendingChips: Story = {
  name: "Chips while a filter loads",
  render: () => (
    <div className="flex gap-2">
      <Chip aria-current="true">On</Chip>
      <Chip>Off</Chip>
      <Chip>
        Turning on
        <ChipPending selected />
      </Chip>
      <Chip aria-current="true">
        Turning off
        <ChipPending selected={false} />
      </Chip>
    </div>
  ),
};

export const Notices: Story = {
  render: () => (
    <div className="flex flex-col gap-3">
      <Notice>War 2 is closed: it is shown for reference.</Notice>
      <Notice tone="danger">Ada changed battlegroup: assign their new defense.</Notice>
    </div>
  ),
};
