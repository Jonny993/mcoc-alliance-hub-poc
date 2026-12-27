import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  ChartColumn,
  Ellipsis,
  Gem,
  LayoutGrid,
  Map,
  Shield,
  Star,
  Target,
  Users,
  Video,
} from "lucide-react";

import { BottomNav, NavRail, Sidebar, type NavGroup, type NavItem } from "./app-nav";
import { Avatar } from "./avatar";
import { Badge, SeasonBadge } from "./badge";
import { PageTitle } from "./page-title";

const groups: NavGroup[] = [
  {
    label: "War",
    items: [
      { id: "war", href: "#war", label: "War plan", shortLabel: "War", icon: Map },
      { id: "defense", href: "#defense", label: "Defense", icon: Shield },
      { id: "counters", href: "#counters", label: "Counters", icon: Target },
      { id: "videos", href: "#videos", label: "Fight videos", shortLabel: "Videos", icon: Video },
    ],
  },
  {
    label: "Alliance",
    items: [
      { id: "roster", href: "#roster", label: "Roster", icon: LayoutGrid },
      {
        id: "members",
        href: "#members",
        label: "Members & invites",
        shortLabel: "Members",
        icon: Users,
        badge: { count: 2, label: "waiting to be linked" },
      },
      { id: "stats", href: "#stats", label: "Stats", icon: ChartColumn },
    ],
  },
  {
    label: "Database",
    items: [
      { id: "champions", href: "#champions", label: "Champions", icon: Star },
      { id: "relics", href: "#relics", label: "Relics", icon: Gem },
    ],
  },
];
const bottom: NavItem[] = [
  groups[0]!.items[0]!,
  groups[0]!.items[1]!,
  groups[1]!.items[0]!,
  groups[0]!.items[2]!,
  {
    id: "more",
    href: "#more",
    label: "More",
    icon: Ellipsis,
    badge: { count: 2, label: "waiting" },
  },
];

const meta = { title: "Navigation/App shell", parameters: { layout: "fullscreen" } } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const PhoneBottomBar: Story = {
  render: () => (
    <div className="flex h-dvh flex-col">
      <main className="flex-1 p-4">
        <PageTitle>Roster</PageTitle>
      </main>
      <BottomNav items={bottom} current="roster" />
    </div>
  ),
};

export const TabletRail: Story = {
  globals: { viewport: { value: "tablet", isRotated: false } },
  render: () => (
    <div className="flex h-dvh">
      <NavRail groups={groups} current="war" />
      <main className="flex-1 p-6">
        <PageTitle>War plan</PageTitle>
      </main>
    </div>
  ),
};

export const DesktopSidebar: Story = {
  globals: { viewport: { value: "desktop", isRotated: false } },
  render: () => (
    <div className="flex h-dvh">
      <Sidebar
        groups={groups}
        current="members"
        header={
          <span className="heading text-fg px-2.5 text-[13px] font-bold">MCOC Alliance HUB</span>
        }
        footer={
          <div className="border-line flex items-center gap-2.5 rounded-md border p-2.5">
            <Avatar name="IlJoo" round className="size-8" />
            <span className="text-small text-fg">IlJoo</span>
          </div>
        }
      />
      <main className="flex flex-1 flex-col gap-4 p-8">
        <div className="flex items-center gap-2">
          <SeasonBadge />
          <span className="text-small text-fg-muted">Season 72</span>
        </div>
        <PageTitle actions={<Badge tone="accent">Planner BG1–3</Badge>}>
          Members & invites
        </PageTitle>
      </main>
    </div>
  ),
};
