import { ONBOARDING_TOUR } from "./flag-names";

/** The screens that have a tour. The roster one is the welcome tour of a new account. */
export const tourIds = [
  "roster",
  "war",
  "defense",
  "members",
  "season",
  "champions",
  "relics",
  "settings",
  "alliance-settings",
  "game-settings",
  "activity",
  "videos",
  "videos-defender",
] as const;
export type TourId = (typeof tourIds)[number];

/** What a person may do on the screen: members read and play, officers plan. */
export type TourRole = "member" | "officer";

export interface TourStep {
  /** CSS selector of what to point at, or "nav" for the navigation that is on screen. */
  target: string;
  title: string;
  body: string;
  /** The text on a tablet or a computer, when it differs from the one of a phone. */
  bodyWide?: string;
  /** What to say when the target is not on the page yet (no data): shown in the middle of the screen. */
  empty?: string;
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
  relics: "/commons/relics",
  settings: "/settings",
  "alliance-settings": "admin",
  "game-settings": "/commons/game-settings",
  activity: "/activity",
  videos: "videos",
  // The replay opens the list; the tour itself starts on a defender's page.
  "videos-defender": "videos",
};

export function tourPath(id: TourId, slug: string): string {
  return paths[id].startsWith("/") ? paths[id] : `/${slug}/${paths[id]}`;
}

/** Tours only an officer can open: they have one version, and one flag. */
const officerOnly: readonly TourId[] = ["members", "season", "alliance-settings", "game-settings"];

/**
 * The account flag that says the tour was shown. The roster keeps the one of the first release.
 * An officer's version of a tour has its own flag, so whoever is made an officer (in any way,
 * and whoever links them) sees every section again on the first visit.
 */
export function tourFlag(id: TourId, role: TourRole = "member"): string {
  if (id === "roster" && role === "member") return ONBOARDING_TOUR;
  return role === "officer" && !officerOnly.includes(id) ? `tour-${id}-officer` : `tour-${id}`;
}

/** Tours that start again when the Guide shows this one: the other screens of the same subject. */
export const linkedTours: Readonly<Partial<Record<TourId, readonly TourId[]>>> = {
  videos: ["videos-defender"],
};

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

const notify = (plan: "war" | "defense"): TourStep => ({
  target: '[aria-label="Notify the players"]',
  title: "Tell the players",
  body: `Sends a notification that the ${plan === "war" ? "attack plan" : "defense"} is ready, or still in progress. You choose who receives it and confirm before it goes out.`,
  side: "bottom",
});

const clear = (plan: "war" | "defense"): TourStep => ({
  target: '[data-tour="plan-clear"]',
  title: "Clear the battlegroup",
  body: `Empties the ${plan === "war" ? "enemy map and the assignments" : "defense"} of this battlegroup, after you confirm. The other battlegroups stay as they are.`,
  side: "bottom",
});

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
          body: "Roster, Defense, War and Settings are in the bar at the bottom. The rest is under More.",
          bodyWide: "Roster, Defense, War and the rest are in the menu on the side.",
        },
        {
          target: '[data-tour="roster-add"]',
          title: "Start with your roster",
          body: "Tap here, then either import Battlegrounds Deck screenshots or add your champions by hand, one by one. Your officers plan the war with it.",
          side: "bottom",
        },
        ...(role === "officer"
          ? [
              {
                target: '[data-tour="roster-player"]',
                title: "Another player's roster",
                body: "As an officer you can open any player's roster here, fix it or upload it for them. Player view shows it as they see it.",
                side: "bottom",
              } satisfies TourStep,
            ]
          : []),
        {
          target: '[data-slot="champion-card"]',
          title: "Your champions",
          body: "Tap one to see or edit it. From its details you can jump to the relic recommended for that champion, and back.",
          side: "top",
        },
        help,
      ];
    case "war":
      return role === "officer"
        ? [
            {
              target: 'nav[aria-label="Wars"]',
              title: "Pick a war",
              body: "Each war of the season is here. The next one opens by itself when matchmaking starts, or you open it by hand from this page.",
              empty:
                "Each war of the season is listed here. The next one opens by itself when matchmaking starts, or you open it by hand from this page. No war is open yet.",
              side: "bottom",
            },
            {
              target: '[aria-label="Matchup"]',
              title: "The matchup",
              body: "Tier, opponent and result. Change them, and the champions the opponent banned, from Settings above.",
              empty:
                "Tier, opponent and result, once a war is open. Change them, and the champions the opponent banned, from Settings.",
              side: "bottom",
            },
            {
              target: '[data-tour="attack-time"]',
              title: "Time left in the attack",
              body: "Type the time the game shows, for example 1d 6:38. The countdown and the attack reminders follow it.",
              empty:
                "Once the attack has started, type here the time the game shows, for example 1d 6:38.",
              side: "bottom",
            },
            battlegroups,
            {
              target: '[data-slot="war-map"] button',
              title: "Fill the enemy map",
              body: "Tap a node to set the enemy defender, assign an attacker and write the fight plan.",
              empty:
                "On the map, tap a node to set the enemy defender, assign an attacker and write the fight plan.",
              side: "top",
            },
            {
              target: '[aria-label="Quick fill defenders"]',
              title: "Quick fill",
              body: "Faster for a whole battlegroup: type the enemy defenders node by node, in the order of the map.",
              empty:
                "Quick fill types the enemy defenders node by node, in the order of the map, for a whole battlegroup.",
              side: "bottom",
            },
            {
              target: '[data-tour="war-progress"]',
              title: "How far you are",
              body: "Defenders and attackers placed out of 50. A red count means a node breaks a route.",
              empty:
                "Here you see the defenders and attackers placed out of 50. A red count means a node breaks a route.",
              side: "bottom",
            },
            {
              target: '[data-tour="war-players"]',
              title: "Your players",
              body: "Each player with their nodes and path, and the champions they must bring. Tap a name to highlight their nodes, then Copy fights to send them as text.",
              empty:
                "Here each player appears with their nodes, path and the champions they must bring. Tap a name to highlight their nodes, then Copy fights.",
              side: "top",
            },
            {
              target: '[aria-label^="Edit the team of"]',
              title: "Who brings what",
              body: "Tap the pencil on a player to set the champions they bring to the war.",
              empty: "On each player the pencil sets the champions they bring to the war.",
              side: "top",
            },
            {
              target: '[data-tour="war-free-nodes"]',
              title: "Nodes without a player",
              body: "Puts the focus on the map on the nodes nobody attacks yet, so you see what is left to assign.",
              empty:
                "This button shows up when some nodes have nobody to attack them, and puts the focus on them on the map.",
              side: "bottom",
            },
            {
              target: '[data-tour="war-deaths"]',
              title: "Deaths",
              body: "Deaths in this battlegroup, and how many count: only the first three on a node cost a bonus.",
              empty:
                "Here you see the deaths of the battlegroup and how many count: only the first three on a node cost a bonus.",
              side: "bottom",
            },
            {
              target: '[aria-labelledby="usable-title"]',
              title: "Rosters of the players",
              body: "The champions each player can bring, already without the ones on defense and the banned ones. Filter by class to find the right attacker.",
              empty:
                "Below the map you find the champions each player can bring, without the ones on defense and the banned ones.",
              side: "top",
            },
            {
              target: '[data-tour="war-export"]',
              title: "Share the plan",
              body: "Export the map, or the players and their assignments, as an image for the group chat.",
              empty:
                "Once something is placed you can export the map, or the players and their assignments, as an image.",
              side: "bottom",
            },
            notify("war"),
            clear("war"),
            help,
          ]
        : [
            {
              target: '[aria-label="Matchup"]',
              title: "The war at a glance",
              body: "Who we fight, the tier and the result.",
              empty: "Once a war is open you see who we fight, the tier and the result here.",
              side: "bottom",
            },
            battlegroups,
            {
              target: '[data-slot="war-map"] button',
              title: "Find your fights",
              body: "Tap a node to see the defender, your attacker, the fight plan and the node effects.",
              empty:
                "On the map, tap a node to see the defender, your attacker, the fight plan and the node effects.",
              side: "top",
            },
            {
              target: '[data-tour="war-players"]',
              title: "Your fights and champions",
              body: "Tap your own name to see your path and your nodes, and the champions you must bring. Copy fights copies your nodes as text.",
              empty:
                "Here, tap your own name to see your path and your nodes, and the champions you must bring. Copy fights copies your nodes as text.",
              side: "top",
            },
            {
              target: '[data-tour="war-free-nodes"]',
              title: "Nodes without a player",
              body: "Puts the focus on the map on the nodes nobody attacks yet.",
              empty:
                "This button shows up when some nodes have nobody to attack them, and puts the focus on them on the map.",
              side: "bottom",
            },
            {
              target: '[data-tour="war-deaths"]',
              title: "Deaths",
              body: "Deaths in this battlegroup, and how many count: only the first three on a node cost a bonus.",
              empty:
                "Here you see the deaths of the battlegroup and how many count: only the first three on a node cost a bonus.",
              side: "bottom",
            },
            {
              target: '[data-tour="war-export"]',
              title: "Export",
              body: "You can export the map, or the players and their assignments, as an image too.",
              empty:
                "Once something is placed you can export the map, or the players and their assignments, as an image too.",
              side: "bottom",
            },
            help,
          ];
    case "defense":
      return role === "officer"
        ? [
            battlegroups,
            {
              target: '[data-tour="defense-diversity"]',
              title: "Diversity",
              body: "Fifty different champions in a battlegroup earn the diversity points. A champion placed twice turns red, and the export asks before it goes out.",
              empty:
                "Fifty different champions in a battlegroup earn the diversity points. A champion placed twice turns red.",
              side: "bottom",
            },
            {
              target: '[data-slot="war-map"] button',
              title: "Place the defenders",
              body: "Tap a node and pick a champion from the players of the battlegroup. Each player can put up to five.",
              empty:
                "On the map, tap a node and pick a champion from the players of the battlegroup. Each player can put up to five.",
              side: "top",
            },
            {
              target: '[data-tour="defense-export"]',
              title: "Share the defense",
              body: "Export the map, or the players with their champions, as an image for the members.",
              empty:
                "Once the defenders are placed you can export the map, or the players with their champions, as an image for the members.",
              side: "bottom",
            },
            notify("defense"),
            clear("defense"),
            help,
          ]
        : [
            battlegroups,
            {
              target: '[data-slot="war-map"] button',
              title: "Where you defend",
              body: "Your officers place the defenders. Tap a node to see who stands there and what the node does, in case you do not remember it.",
              empty:
                "Your officers place the defenders on the map. Tap a node to see who stands there and what the node does, in case you do not remember it.",
              side: "top",
            },
            {
              target: '[data-tour="defense-export"]',
              title: "Export",
              body: "Once the defenders are placed you can export the map, or the players with their champions, as an image too.",
              side: "bottom",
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
          target: '[data-tour="member-add"]',
          title: "Add a player",
          body: "Adds a player to the battlegroup you are looking at, with their in-game name. A battlegroup holds ten.",
          side: "bottom",
        },
        {
          target: '[data-tour="members-tools"]',
          title: "Import and export",
          body: "Import the list from a file, or export it as CSV or JSON. The Admin can also copy players to another alliance.",
          side: "bottom",
        },
        {
          target: 'section[aria-label^="Battlegroup "] li',
          title: "A player",
          body: "Officers come first. Not linked means nobody has signed in as this player yet. The menu edits the player, moves them or removes them.",
          side: "top",
        },
        {
          target: '[data-tour="person-group"]',
          title: "Players of one person",
          body: "Somebody who plays more than one player has them together here, one under the other. In the menu of a player, Alt account of… adds another player to the same person. Up to 3.",
          empty:
            "Somebody who plays more than one player has them together under a colored bar. None here yet: in the menu of a player, Alt account of… adds another player to the same person. Up to 3.",
          side: "top",
        },
        {
          target: '[aria-label="Waiting to be linked"]',
          title: "People waiting for you",
          body: "Somebody signed in with an invite link or a general one. Link them to their player here.",
          side: "top",
        },
        {
          target: '[aria-label="Invite links"]',
          title: "Invite your players",
          body: "A personal link (the link button on a player's row) registers them and puts them straight into that player. A general link registers them too, but they wait in the list above until an officer links them.",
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
          target: '[data-tour="participation"]',
          title: "Wars we play",
          body: "Season wars and off season wars each have a switch. On: every war of that kind opens by itself when matchmaking starts. Off: the alliance skips them, and you can still open one by hand from War. A change applies from the next war.",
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
          body: "Tap a champion for abilities, synergies, immunities and how to play it. From there you can jump to its recommended relic, and the arrow at the top brings you back.",
          side: "top",
        },
        help,
      ];
    case "videos":
      return [
        {
          target: '[data-slot="search-field"]',
          title: "Search the videos",
          body: "Type a champion and a node, like strange hulkling node 3. The words can be in any order.",
          side: "bottom",
        },
        {
          target: '[aria-label="Filters"]',
          title: "Filter",
          body: "Narrow the list by season, tier, node or the class of the defender. Reset clears everything.",
          side: "bottom",
        },
        {
          target: '[data-slot="champion-card"]',
          title: "Pick a defender",
          body: "Tap one to see the videos filmed against it. If you searched for a node, it opens on that node.",
          empty:
            "Each defender that has videos appears here. Tap one to see the videos filmed against it. There are no videos yet.",
          side: "top",
        },
        {
          target: '[data-tour="videos-add"]',
          title: "Add a video",
          body: "Paste a YouTube link, say the defender and the counter and the node. Everybody in the alliance can add one.",
          side: "bottom",
        },
        help,
      ];
    case "videos-defender":
      return [
        {
          target: 'select[aria-label="Node"]',
          title: "Pick a node",
          body: "The same defender stands on different nodes. Choose one to see only its videos, or all of them.",
          side: "bottom",
        },
        {
          target: '[data-slot="fight-video-card"]',
          title: "Watch the fight",
          body: "Tap the play button. On an iPhone it opens full screen; the small button on the picture plays it in the page. Notes, when there are any, are under the names.",
          empty:
            "Each fight has a card here: tap the play button to watch it. There are no videos yet.",
          side: "top",
        },
        {
          target: '[data-slot="fight-video-card"] [title="Edit"]',
          title: role === "officer" ? "Edit or remove" : "Your videos",
          body:
            role === "officer"
              ? "As an officer you can change or remove any video. The last button opens it on YouTube."
              : "You can change or remove the videos you added. The last button opens the video on YouTube.",
          empty:
            role === "officer"
              ? "As an officer you can change or remove any video here."
              : "You can change or remove the videos you added, and only those.",
          side: "top",
        },
        {
          target: '[data-tour="videos-add"]',
          title: "Add another",
          body: "Adds a video for this defender: you only choose the counter and the node.",
          side: "bottom",
        },
        help,
      ];
    case "relics":
      return [
        {
          target: '[role="search"]',
          title: "Search a relic",
          body: "Type a name or a stat, or pick a class or a type to narrow the list.",
          side: "bottom",
        },
        {
          target: '[aria-label$=": show details"]',
          title: "Open the details",
          body: "Tap a relic for its stats and the champions that use it: from there you can open the champion's details. The arrow at the top brings you back.",
          side: "top",
        },
        help,
      ];
    case "settings":
      return [
        {
          target: '[aria-label="Sign-in methods"]',
          title: "How you sign in",
          body: "Connect more than one method (Google, Discord, Telegram, LINE) so you can still get in if one fails.",
          side: "bottom",
        },
        {
          target: '[aria-label="Playing as"]',
          title: "Playing as",
          body: "You play more than one player here. Tap one to switch: the app then opens as that player, and the notifications of all of them keep coming.",
          empty:
            "If you play more than one player in the alliance, a list here lets you switch between them, and the notifications of all of them keep coming. You play one.",
          side: "bottom",
        },
        ...(role === "officer"
          ? [
              {
                target: '[data-tour="test-as-player"]',
                title: "Test as player",
                body: "For the Admin: Test shows the app with only the rights of the player you play as, to see what a member sees. Back to Admin turns it off.",
                empty:
                  "The Admin has a Test as player switch here, to see the app with only the rights of a player. It is not for your account.",
                side: "bottom",
              } satisfies TourStep,
            ]
          : []),
        {
          target: "#notifications",
          title: "Notifications",
          body:
            role === "officer"
              ? "Switch on This device and tap Allow when your phone asks, then choose what to receive. As an officer you also get Join requests: somebody used an invite link and waits to be linked. On iPhone, install the app first."
              : "Switch on This device and tap Allow when your phone asks, then choose what to receive. On iPhone, install the app first.",
          side: "top",
        },
        {
          target: '[data-tour="install-card"]',
          title: "Install the app",
          body: "Add MCOC Hub to your home screen: it opens full screen and keeps you signed in.",
          side: "top",
        },
        {
          target: '[data-tour="theme-picker"]',
          title: "Pick a theme",
          body: "Three looks, each light or dark. It is saved on this device only.",
          side: "top",
        },
        help,
      ];
    case "alliance-settings":
      return [
        {
          target: '[aria-label="Rename the alliance"]',
          title: "Rename",
          body: "Change the name and the tag of the alliance.",
          side: "bottom",
        },
        {
          target: '[aria-label="Delete the alliance"]',
          title: "Delete",
          body: "Moves the alliance to the archive. The Admin can restore it from My alliances.",
          side: "bottom",
        },
        {
          target: '[data-tour="members-link"]',
          title: "Players and invites",
          body: "Players, roles and invite links are in Members & invites.",
          side: "top",
        },
        help,
      ];
    case "activity":
      return [
        {
          target: '[data-tour="activity-online"]',
          title: "Who is online",
          body: "People seen in the last five minutes, with the kind of device. Below, the last time everybody else was seen. Tap a person to filter the log by them.",
          side: "bottom",
        },
        {
          target: '[data-tour="activity-kinds"]',
          title: "Visits and changes",
          body: "Visits are the sections people opened. Changes are what they saved: members, invites, alliances, game settings, roster removals, war and defense results.",
          side: "bottom",
        },
        {
          target: '[data-tour="activity-filters"]',
          title: "Filter the log",
          body: "Narrow it by person, section or alliance. It opens on the alliance you are in; choose All alliances to see everything.",
          side: "bottom",
        },
        {
          target: '[data-tour="activity-log"]',
          title: "The log",
          body: "One line for each visit or change, with who, where and when. Rows are kept for 90 days.",
          side: "top",
        },
        {
          target: '[aria-label="Refresh"]',
          title: "Refresh",
          body: "The page never updates by itself. Tap here to load the latest activity with the same filters.",
          side: "bottom",
        },
        help,
      ];
    case "game-settings":
      return [
        {
          target: '[data-tour="ascension-limits"]',
          title: "Highest ascension",
          body: "The top ascension each star level can reach. It is the same for every alliance and limits what a roster can hold.",
          side: "bottom",
        },
        {
          target: '[data-tour="war-calendar"]',
          title: "War calendar",
          body: "Seasons and off seasons with their dates, read every day from Kabam's announcements. Pick a period to see its globals and bans.",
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
