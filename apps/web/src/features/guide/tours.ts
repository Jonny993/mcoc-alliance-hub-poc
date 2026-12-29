import { ONBOARDING_TOUR } from "./flag-names";

/** The screens that have a tour. The roster one is the welcome tour of a new account. */
export const tourIds = ["roster", "war", "defense", "members", "season", "champions"] as const;
export type TourId = (typeof tourIds)[number];

/** What a person may do on the screen: members read and play, officers plan. */
export type TourRole = "member" | "officer";

export interface TourStep {
  /** CSS selector of what to point at, or "nav" for the navigation that is on screen. */
  target: string;
  title: string;
  body: string;
  side?: "top" | "bottom" | "left" | "right";
}

/** Where each tour lives, under the alliance (or, for Champions, shared by all). */
const paths: Record<TourId, string> = {
  roster: "roster",
  war: "war",
  defense: "defense",
  members: "members",
  season: "season",
  champions: "/commons/champions",
};

export function tourPath(id: TourId, slug: string): string {
  return paths[id].startsWith("/") ? paths[id] : `/${slug}/${paths[id]}`;
}

/** The account flag that says the tour was shown. The roster keeps the one of the first release. */
export function tourFlag(id: TourId): string {
  return id === "roster" ? ONBOARDING_TOUR : `tour-${id}`;
}

export function isTourId(value: string): value is TourId {
  return (tourIds as readonly string[]).includes(value);
}

const help: TourStep = {
  target: '[data-tour="help"]',
  title: "Stuck? Tap the ?",
  body: "Every screen has one. It opens the guide at the right place, and the arrow at the top brings you back.",
  side: "bottom",
};

const battlegroups: TourStep = {
  target: 'nav[aria-label="Battlegroups"]',
  title: "Pick the battlegroup",
  body: "The alliance plays in three battlegroups of ten. Switch between them here.",
  side: "bottom",
};

/**
 * The steps of a tour for a role. A step whose target is not on screen (nothing to show yet, or a
 * part this person does not see) is skipped when the tour starts.
 */
export function tourSteps(id: TourId, role: TourRole): TourStep[] {
  switch (id) {
    case "roster":
      return [
        {
          target: "nav",
          title: "Everything is here",
          body: "Roster, Defense, War and Settings are in the bar at the bottom of a phone, or in the menu on the side. The rest is under More.",
        },
        {
          target: '[data-tour="roster-add"]',
          title: "Start with your roster",
          body: "Tap here, then Import Battlegrounds Deck screenshots. Your officers plan the war with it.",
          side: "bottom",
        },
        help,
      ];
    case "war":
      return role === "officer"
        ? [
            {
              target: 'nav[aria-label="Wars"]',
              title: "Pick a war",
              body: "Each war of the season is here. Open the next one when matchmaking is done.",
              side: "bottom",
            },
            {
              target: '[aria-label="Matchup"]',
              title: "The matchup",
              body: "Tier, opponent and result. Change them from the war settings above.",
              side: "bottom",
            },
            battlegroups,
            {
              target: '[data-slot="war-map"] button',
              title: "Fill the enemy map",
              body: "Tap a node to set the enemy defender, assign an attacker and write the fight plan.",
              side: "top",
            },
            {
              target: '[aria-label="Quick fill defenders"]',
              title: "Quick fill",
              body: "Faster for a whole battlegroup: type the enemy defenders node by node, in the order of the map.",
              side: "bottom",
            },
            help,
          ]
        : [
            {
              target: '[aria-label="Matchup"]',
              title: "The war at a glance",
              body: "Who we fight, the tier and the result.",
              side: "bottom",
            },
            battlegroups,
            {
              target: '[data-slot="war-map"] button',
              title: "Find your fights",
              body: "Tap a node to see the defender, your attacker, the fight plan and the node effects.",
              side: "top",
            },
            help,
          ];
    case "defense":
      return role === "officer"
        ? [
            battlegroups,
            {
              target: '[data-slot="war-map"] button',
              title: "Place the defenders",
              body: "Tap a node and pick a champion from the players of the battlegroup. A champion placed twice turns red.",
              side: "top",
            },
            help,
          ]
        : [
            battlegroups,
            {
              target: '[data-slot="war-map"] button',
              title: "Where you defend",
              body: "Your officers place the defenders. Tap a node to see who stands there.",
              side: "top",
            },
            help,
          ];
    case "members":
      return [
        {
          target: '[aria-label="Members sections"]',
          title: "Players and invites",
          body: "Players lists the alliance by battlegroup. Invites has the people waiting to be linked and the invite links.",
          side: "bottom",
        },
        battlegroups,
        {
          target: '[aria-label="Waiting to be linked"]',
          title: "People waiting for you",
          body: "Somebody signed in with an invite link or a general one. Link them to their player here.",
          side: "top",
        },
        {
          target: '[aria-label="Invite links"]',
          title: "Invite your players",
          body: "Send each player their own link, or share a general one for the whole alliance.",
          side: "top",
        },
        help,
      ];
    case "season":
      return [
        {
          target: '[aria-label="Current season"]',
          title: "The season",
          body: "It starts by itself with the game calendar, and the dates are the same for every alliance.",
          side: "bottom",
        },
        {
          target: '[aria-label="Defense global"]',
          title: "The defense global",
          body: "The global that applies to the defense of this season. Globals and bans are set in Game settings.",
          side: "top",
        },
        {
          target: '[aria-label="Bans per tier"]',
          title: "Bans per tier",
          body: "Fixed bans and ban-immune champions of each tier. A war takes them from its tier.",
          side: "top",
        },
        help,
      ];
    case "champions":
      return [
        {
          target: '[role="search"]',
          title: "Search a champion",
          body: "Type a name, or pick a class to narrow the list.",
          side: "bottom",
        },
        {
          target: '[data-slot="champion-card"]',
          title: "Open the details",
          body: "Tap a champion for abilities, synergies, immunities and how to play it. The arrow at the top brings you back.",
          side: "top",
        },
        help,
      ];
  }
}

/** The address of a section with its tour asked for. Each ask has its own number, so Back does not start it again. */
export function tourHref(slug: string, id: TourId = "roster"): string {
  return `${tourPath(id, slug)}?tour=${Date.now()}`;
}
