import {
  Activity,
  BookOpen,
  CalendarDays,
  ChartColumn,
  Ellipsis,
  Gem,
  LayoutGrid,
  Map,
  Shield,
  ShieldCheck,
  Settings,
  SlidersHorizontal,
  Star,
  Target,
  Users,
  Video,
} from "lucide-react";
import type { NavGroup, NavItem } from "@mcoc/ui/app-nav";

import { isAllianceSection } from "@/features/alliance/slug";

export interface Section {
  id: string;
  href: string;
  title: string;
  /** Milestone that delivers the section (see docs/ROADMAP.md). */
  milestone: string;
  summary: string;
}

/** The sections of the app, grouped as in the design system's sidebar. */
export const navGroups: NavGroup[] = [
  {
    label: "War",
    items: [
      { id: "war", href: "/war", label: "War plan", shortLabel: "War", icon: Map },
      { id: "defense", href: "/defense", label: "Defense", icon: Shield },
      { id: "counters", href: "/counters", label: "Counters", icon: Target },
      { id: "videos", href: "/videos", label: "Fight videos", shortLabel: "Videos", icon: Video },
      { id: "roster", href: "/roster", label: "Roster", icon: LayoutGrid },
    ],
  },
  {
    // For officers; the settings of the alliance are the hub admin's.
    label: "Admin",
    items: [
      {
        id: "members",
        href: "/members",
        label: "Members & invites",
        shortLabel: "Members",
        icon: Users,
      },
      {
        id: "season",
        href: "/season",
        label: "War season",
        shortLabel: "Season",
        icon: CalendarDays,
      },
      { id: "stats", href: "/stats", label: "Stats", icon: ChartColumn },
      { id: "activity", href: "/activity", label: "Activities", icon: Activity },
      {
        id: "admin",
        href: "/admin",
        label: "Alliance settings",
        shortLabel: "Alliance",
        icon: ShieldCheck,
      },
      // Rules of the game, shared by every alliance.
      {
        id: "game-settings",
        href: "/commons/game-settings",
        label: "Game settings",
        shortLabel: "Game",
        icon: SlidersHorizontal,
      },
    ],
  },
  {
    label: "Database",
    items: [
      { id: "champions", href: "/commons/champions", label: "Champions", icon: Star },
      { id: "relics", href: "/commons/relics", label: "Relics", icon: Gem },
    ],
  },
  {
    label: "Help",
    items: [{ id: "guide", href: "/guide", label: "Guide", icon: BookOpen }],
  },
];

const allItems = navGroups.flatMap((group) => group.items);

function item(id: string): NavItem {
  const found = allItems.find((entry) => entry.id === id);
  if (!found) throw new Error(`Unknown section ${id}`);
  return found;
}

/** Phone bottom bar: roster, defense, war, settings and More (the rest). */
export const bottomItems: NavItem[] = [
  item("roster"),
  item("defense"),
  item("war"),
  { id: "settings", href: "/settings", label: "Settings", icon: Settings },
  { id: "more", href: "/more", label: "More", icon: Ellipsis },
];

/**
 * Sections not built yet (they only show a placeholder): hidden from every menu, while the pages
 * stay reachable by address. Remove an id from here when its section is delivered.
 */
export const hiddenIds: readonly string[] = ["counters", "videos", "stats"];

/** The entries somebody without that right does not see, and the ones not built yet. */
export function isShown(id: string, rights: { admin: boolean; planner: boolean }): boolean {
  if (hiddenIds.includes(id)) return false;
  if (id === "admin" || id === "activity") return rights.admin;
  if (["members", "season", "stats", "game-settings"].includes(id)) return rights.planner;
  return true;
}

/** Sections reached from More on phone. */
export const moreIds = [
  "counters",
  "videos",
  "season",
  "members",
  "stats",
  "admin",
  "activity",
  "game-settings",
  "champions",
  "relics",
  "guide",
];

export const sections: Record<string, Section> = {
  war: {
    id: "war",
    href: "/war",
    title: "War plan",
    milestone: "M6",
    summary:
      "Pick a battlegroup, see the map, the bans for the war and your fights, and assign paths and nodes.",
  },
  defense: {
    id: "defense",
    href: "/defense",
    title: "Defense",
    milestone: "M6",
    summary: "Place defenders on the map for each battlegroup.",
  },
  counters: {
    id: "counters",
    href: "/counters",
    title: "Counters",
    milestone: "M7",
    summary: "Which champions in the alliance beat a defender on a node.",
  },
  videos: {
    id: "videos",
    href: "/videos",
    title: "Fight videos",
    milestone: "M7",
    summary: "Fight videos, by node and defender.",
  },
  roster: {
    id: "roster",
    href: "/roster",
    title: "Roster",
    milestone: "M5",
    summary:
      "Every member's champions with rarity, rank, ascension and signature level, with filters.",
  },
  members: {
    id: "members",
    href: "/members",
    title: "Members & invites",
    milestone: "M4",
    summary: "Members, roles, battlegroups and planners; invite players to the alliance.",
  },
  stats: {
    id: "stats",
    href: "/stats",
    title: "Alliance stats",
    milestone: "M5",
    summary: "Class distribution, most owned champions and war coverage.",
  },
  champions: {
    id: "champions",
    href: "/commons/champions",
    title: "Champions",
    milestone: "M3",
    summary: "The champion database from community sources, with abilities and synergies.",
  },
  relics: {
    id: "relics",
    href: "/commons/relics",
    title: "Relics",
    milestone: "M3",
    summary: "The relic database, filterable by class, type and runes.",
  },
};

/** The section a path belongs to, for the active navigation item. */
export function sectionIdForPath(pathname: string): string | undefined {
  const [first, second] = pathname.split("/").filter(Boolean);
  // Under /<tag>/ and /commons/ the section is the second part.
  const section = first === "commons" || isAllianceSection(second) ? second : first;
  if (section === "more" || section === "settings") return section;
  return allItems.some((entry) => entry.id === section) ? section : undefined;
}
