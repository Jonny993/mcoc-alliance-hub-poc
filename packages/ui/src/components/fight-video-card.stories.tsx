import type { Meta, StoryObj } from "@storybook/react-vite";

import { Badge } from "./badge";
import { FightVideoCard } from "./fight-video-card";

const meta = {
  title: "Game/FightVideoCard",
  component: FightVideoCard,
  args: {
    counter: { name: "Hulkling", championClass: "cosmic" },
    defender: { name: "Doctor Strange", championClass: "mystic" },
    embedSrc: "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ",
    watchHref: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    note: "Intercept on the last special, then bait the heavy and parry.",
    meta: (
      <>
        <Badge tone="accent">Node 41 · S72</Badge>
        <Badge>T2</Badge>
        <span className="text-fg-muted text-[12px]">Mario · 2 days ago</span>
      </>
    ),
  },
} satisfies Meta<typeof FightVideoCard>;

export default meta;
export const Default: StoryObj<typeof meta> = {};
