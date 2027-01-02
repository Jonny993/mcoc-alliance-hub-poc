/**
 * What each release brought, in plain words for the players. Newest first. Every release adds one
 * entry here (even a release of small fixes), in the pull request that prepares it: the sheet
 * opens once per person on the first start after it. The GitHub release notes are for developers
 * and are not used here.
 */
export type WhatsNewIcon = "news" | "video" | "tap" | "menu" | "polish" | "plan";

export interface WhatsNewItem {
  icon: WhatsNewIcon;
  title: string;
  text: string;
  /** Shown only to officers (and the hub admin): a thing members cannot use. */
  officers?: boolean;
}

export interface WhatsNewEntry {
  /** A day, `YYYY-MM-DD`: names the entry, and the flag that remembers it was seen. */
  id: string;
  intro: string;
  items: WhatsNewItem[];
}

export const releases: readonly WhatsNewEntry[] = [
  {
    id: "2027-01-03",
    intro: "A fix for officers planning the defense.",
    items: [
      {
        icon: "plan",
        title: "Moved players show in the defense",
        text: "When a player changes battlegroup, the defense shows them in the new one as soon as the attack ends, and always in an off season.",
        officers: true,
      },
    ],
  },
  {
    id: "2027-01-02",
    intro: "A few things you can use today.",
    items: [
      {
        icon: "news",
        title: "What's new",
        text: "This sheet opens after every update. You can read it again anytime from Settings.",
      },
      {
        icon: "video",
        title: "Fight videos",
        text: "Watch how others beat a defender, per node. Anyone can add a video.",
      },
      {
        icon: "tap",
        title: "Quick fill starts at the first empty node",
        text: "Open it and keep tapping: no more scrolling to find where you stopped.",
        officers: true,
      },
      {
        icon: "menu",
        title: "Menu taps feel alive",
        text: "The icon you tap blinks until the page is ready.",
      },
      {
        icon: "polish",
        title: "Cleaner screens",
        text: "Buttons, titles and messages look the same everywhere, and forms tell you which field is missing.",
      },
    ],
  },
];
