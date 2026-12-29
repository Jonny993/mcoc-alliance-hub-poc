/**
 * All the copy of the guide and of the Battlegrounds Deck tutorial, kept apart from the components so a
 * second language only needs a second file (see the i18n issue, #164).
 */

export interface GuideText {
  title: string;
  body: string;
}

/** Who a part of the guide is for. Each role also sees everything meant for the ones before it. */
export type GuideRole = "member" | "officer" | "admin";

const roleRank: Record<GuideRole, number> = { member: 0, officer: 1, admin: 2 };

/** The tutorials with pictures that a step can open in place. */
export type GuideTutorial = "battle-deck" | "quick-fill";

/** A step of a topic: some text, or a whole tutorial shown in its place. */
export type GuideTopicStep = (GuideText | { tutorial: GuideTutorial }) & {
  /** The lowest role that sees this step. Everybody when left out. */
  from?: GuideRole;
};

export interface GuideTopic {
  /** Stable: screens and tours link to it (`/guide?topic=<id>`). */
  id: string;
  title: string;
  /** The lowest role that sees this topic. Everybody when left out. */
  from?: GuideRole;
  steps: readonly GuideTopicStep[];
}

function allowed(role: GuideRole, from: GuideRole | undefined): boolean {
  return roleRank[role] >= roleRank[from ?? "member"];
}

/** The guide as one role sees it: the topics and the steps meant for that role, nothing else. */
export function guideFor(role: GuideRole): GuideTopic[] {
  return guideTopics
    .filter((topic) => allowed(role, topic.from))
    .map((topic) => ({ ...topic, steps: topic.steps.filter((step) => allowed(role, step.from)) }))
    .filter((topic) => topic.steps.length > 0);
}

/** Whether this role finds the topic in the guide. */
export function hasTopic(role: GuideRole, id: string): boolean {
  return guideFor(role).some((topic) => topic.id === id);
}

/** Steps to allow notifications again, per kind of device, after they were refused. */
export const unblockSteps: Record<"ios" | "android" | "computer", readonly GuideText[]> = {
  ios: [
    { title: "Open the Settings app", body: "The one of your iPhone or iPad." },
    { title: "Tap Notifications, then MCOC Hub", body: "It is in the list of apps." },
    { title: "Switch on Allow Notifications", body: "Then come back here." },
  ],
  android: [
    {
      title: "Open the settings of the app",
      body: "Hold the MCOC Hub icon and tap App info. In a browser, tap the icon next to the address.",
    },
    { title: "Tap Notifications or Permissions", body: "Find the notifications of MCOC Hub." },
    { title: "Allow them", body: "Then come back here." },
  ],
  computer: [
    { title: "Click the icon next to the address", body: "It opens the settings of this site." },
    { title: "Allow Notifications", body: "Then reload the page." },
  ],
};

/** The guide, in the order it is shown. What differs by role is marked `from`. */
export const guideTopics: readonly GuideTopic[] = [
  {
    id: "start",
    title: "First steps",
    steps: [
      {
        title: "Install the app",
        body: "Tap the download icon at the top, or open Settings and tap How to install. You stay signed in and open it like any other app.",
      },
      {
        title: "Find your way around",
        body: "On a phone, Roster, Defense, War and Settings are in the bar at the bottom; everything else is under More. On larger screens everything is in the menu on the left.",
      },
      {
        title: "Check your alliance",
        body: "The name of your alliance is at the top of the screen. If you belong to more than one, tap it to switch.",
      },
      {
        title: "Fill your roster",
        body: "This is the most useful thing you can do: officers plan the defense and the war with it.",
      },
      {
        from: "officer",
        title: "Your tools are in the Admin group",
        body: "Under More, or in the menu on the side, Members & invites and War season are for officers. Game settings is there too, and Alliance settings only for the hub admin.",
      },
    ],
  },
  {
    id: "roster",
    title: "Your roster",
    steps: [
      {
        title: "Two ways to add champions",
        body: "Open Roster and tap Add champion(s) at the top right. Import Battlegrounds Deck screenshots fills in many champions at once and is the best way to start. Add one by hand is for a single champion.",
      },
      { tutorial: "battle-deck" },
      {
        title: "Or add one by hand",
        body: "Add champion(s), then Add one by hand. Search the champion, choose stars, rank, signature level and ascension, and save.",
      },
      {
        title: "Verify estimated values",
        body: "A question mark means a value was estimated. Tap the champion and Verify to confirm or correct it. Values you typed always win over a later import.",
      },
      {
        title: "Change or remove a champion",
        body: "Tap a champion you already have to change or remove it. The same champion at different stars is a separate entry. To start over, the bin at the top removes the whole roster, after you confirm.",
      },
      {
        title: "Find a champion fast",
        body: "Filter by stars, rank or class. Nothing is filtered when the page opens, and sorting puts the strongest first.",
      },
      {
        from: "officer",
        title: "Look after other rosters",
        body: "Use the member list at the top of Roster to open the roster of any player and fix or import it for them. Player view shows what they see themselves.",
      },
    ],
  },
  {
    id: "notifications",
    title: "Turn on notifications",
    steps: [
      {
        title: "iPhone and iPad: install the app first",
        body: "Notifications arrive only in the app on your Home Screen. Open Settings and tap How to install.",
      },
      {
        title: "Switch on This device",
        body: "Open Settings, find Notifications, switch on This device and tap Allow when your phone asks. Do it on every device you use.",
      },
      {
        title: "Choose what to receive",
        body: "Under What to receive there is one switch for each kind. Everything is also in the list under the bell.",
      },
      {
        title: "If they are blocked",
        body: "Your phone does not ask twice. Allow them in the settings of your phone or browser, under the notifications of MCOC Hub.",
      },
    ],
  },
  {
    id: "defense",
    title: "Defense",
    steps: [
      {
        title: "Open Defense",
        body: "It opens on your battlegroup. Pick another battlegroup from the tabs at the top.",
      },
      {
        title: "Find your defenders",
        body: "Tap a node to see the champion, the player and the node effects. Then place your defenders on the same nodes in the game.",
      },
      {
        from: "officer",
        title: "Place the defenders",
        body: "Tap a node to choose the player and the champion. Fill places the rest at random. Only champions the player owns are offered.",
      },
      {
        from: "officer",
        title: "Watch the red champions",
        body: "A champion placed twice in a battlegroup is shown in red and costs diversity points. Saving asks you to confirm.",
      },
      {
        from: "officer",
        title: "Share it",
        body: "Export makes an image of the map, or of the list of players, to send to the group.",
      },
    ],
  },
  {
    id: "war",
    title: "War",
    steps: [
      {
        title: "Open War",
        body: "It opens on your battlegroup. Tap your name in the player list to highlight your nodes; Copy fights copies them as text.",
      },
      {
        title: "Read the node before fighting",
        body: "Tap a node for the defender, your attacker, the fight strategy, the video link and the node effects.",
      },
      {
        title: "Say how it went",
        body: "In Attack check tell your officers whether you joined the attack. Before it ends, the app reminds who has not answered.",
      },
      {
        from: "officer",
        title: "Open the war",
        body: "Wars open by themselves from the game calendar, a little after matchmaking. In War, open Settings for the tier, the opposing alliance, the opposing bans and the time the attack ends.",
      },
      {
        from: "officer",
        title: "Enter the enemy defenders",
        body: "Quick fill goes through the nodes one after the other. Nothing is saved until you tap Save.",
      },
      { from: "officer", tutorial: "quick-fill" },
      {
        from: "officer",
        title: "Assign the fights",
        body: "Tap a node to choose the attacker, the player and the fight strategy. A red route means the attacker cannot reach the node that way. The pencil on a player card edits the champions they bring.",
      },
      {
        from: "officer",
        title: "Use the suggested counters",
        body: "On a node, Suggested counters lists who in the alliance owns a champion that beats the defender. Champions already on the defense are never offered.",
      },
      {
        from: "officer",
        title: "Record deaths and the result",
        body: "Attack info on a node holds the deaths: each node has three attack bonuses and any death loses one. Set the war result when it ends; it also tunes the counters.",
      },
      {
        from: "officer",
        title: "Closed wars",
        body: "Opening the next war closes the previous one: it stays readable but cannot be edited. Reopen brings it back, for results entered late.",
      },
    ],
  },
  {
    id: "members",
    title: "Members and invites",
    from: "officer",
    steps: [
      {
        title: "Add the players",
        body: "Open Members & invites, pick a battlegroup and add each player with their in-game name. An alliance has up to 30 players, 10 in each battlegroup.",
      },
      {
        title: "Send each player their link",
        body: "Tap the link button on a player's row and send that link only to them. It works once, and whoever accepts it becomes that player.",
      },
      {
        title: "Or share a general link",
        body: "In the Invites tab, create an invite link. People who accept it appear under Waiting to be linked until you link them to a player. Nobody picks a player by themselves.",
      },
      {
        title: "Roles and battlegroups",
        body: "Open a player to change their battlegroup or make them an officer. Officers manage everything in the alliance except renaming or deleting it, and they cannot remove officers they did not appoint.",
      },
      {
        title: "Somebody leaves",
        body: "Remove the player. Their name stays on past wars and nodes, so nothing breaks. Only the hub admin sees the Disabled tab, where a player can be brought back.",
      },
    ],
  },
  {
    id: "season",
    title: "War season and calendar",
    from: "officer",
    steps: [
      {
        title: "Seasons follow the game",
        body: "Seasons and their wars come from the game calendar and are the same for every alliance. Open War season to see the current one.",
      },
      {
        title: "Choose the wars you play",
        body: "Under Wars we play, switch Season wars and Off season wars on or off. Wars of a kind you switched off are not opened for you.",
      },
      {
        title: "Past seasons",
        body: "Past seasons are listed at the bottom. Open one to see the defense you had then.",
      },
    ],
  },
  {
    id: "game-settings",
    title: "Game settings",
    from: "officer",
    steps: [
      {
        title: "Where it is",
        body: "Game settings is in the Admin group and opens from the dashboard too. What you set here is for the whole game, not for one alliance.",
      },
      {
        title: "Globals and bans",
        body: "In War calendar pick the period: its attack and defense globals and the champions banned in each tier are set there.",
      },
      {
        from: "admin",
        title: "Dates and limits",
        body: "Only the hub admin changes the dates of a period and the highest ascension of each rarity.",
      },
    ],
  },
  {
    id: "alliance-settings",
    title: "Alliance settings",
    from: "admin",
    steps: [
      {
        title: "Create and manage alliances",
        body: "The dashboard lists every alliance. Add alliance asks for the name and the tag; the tag becomes the address of its pages.",
      },
      {
        title: "Rename or archive",
        body: "Alliance settings renames an alliance or archives it. Deleted alliances are kept apart on the dashboard, so one can be restored.",
      },
    ],
  },
  {
    id: "champions",
    title: "Look up a champion",
    steps: [
      {
        title: "Open Champions",
        body: "On a phone it is under More, in Database. On larger screens it is in the menu on the side.",
      },
      {
        title: "Search or filter",
        body: "Type a name, or tap a class to narrow the list. Sort by prestige or by name.",
      },
      {
        title: "Open the details",
        body: "Tap a champion for abilities, synergies, immunities and how to play it. The arrows at the top go to the previous and next champion; the back arrow returns to the list.",
      },
    ],
  },
  {
    id: "relics",
    title: "Look up a relic",
    steps: [
      {
        title: "Open Relics",
        body: "It is next to Champions, under Database.",
      },
      {
        title: "Filter",
        body: "Narrow the list by class, type and runes. Tap a relic for its stats.",
      },
    ],
  },
  {
    id: "settings",
    title: "Settings",
    steps: [
      {
        title: "Look and feel",
        body: "Pick a theme, light or dark, in Settings.",
      },
      {
        title: "Install and notifications",
        body: "How to install and the notification switches are in Settings too.",
      },
      {
        title: "Sign-in methods",
        body: "Link another way to sign in, such as Google or Discord, so you can always get back in.",
      },
    ],
  },
];

/** Shown in this order; `image` names a file in the private asset storage (`tutorial/<image>.webp`). */
export const battleDeckSteps: readonly (GuideText & { image?: string; warning?: string })[] = [
  {
    title: "Tap Fight!",
    body: "On the home screen of the game, tap Fight! at the top.",
    image: "game-fight",
  },
  {
    title: "Open Battlegrounds",
    body: "Swipe through the cards until you find Battlegrounds, then tap it.",
    image: "game-battlegrounds",
  },
  {
    title: "Open your Battlegrounds Deck",
    body: "Tap the Battlegrounds Deck tile.",
    image: "game-battle-deck",
  },
  {
    title: "Clear the deck before every screenshot",
    warning: "Important: always tap Clear deck first.",
    body: "The counter at the bottom left must say 0 drafted. Drafted cards are dimmed and can be read wrongly or missed. A grey Clear deck button means the deck is already empty.",
    image: "battle-deck-empty",
  },
  {
    title: "Screenshot the whole grid",
    body: "With the deck still empty, take a screenshot, scroll, and take the next one. Keep one row from the previous screenshot: a row that is half hidden can be missed.",
    image: "battle-deck-scroll",
  },
  {
    title: "Keep the original pictures",
    body: "Use the screenshots from your photo gallery. Cropped copies, or copies sent through a chat app, are often too small to read.",
  },
  {
    title: "Import and check",
    body: "Choose all the screenshots at once. Fix the cards marked in red, look at the violet ones, then import.",
  },
];

/**
 * Shown inside the war quick fill (officers only). `route` adds the order in which the nodes are
 * walked as a list; `image` names a file in the private asset storage (`tutorial/<image>.webp`).
 */
export const quickFillSteps: readonly (GuideText & { route?: boolean; image?: string })[] = [
  {
    title: "Fill a whole battlegroup in minutes",
    body: "Copy the opposing defenders from the game map, node after node, with the keyboard always open. Nothing is saved until you tap Save.",
  },
  {
    title: "Follow the order of the map",
    body: "Walk the map the way you scroll it in the game: down the first column, back up the next one, then the islands and the diamond. The next node comes up by itself after every champion. The next steps show each stretch.",
    route: true,
  },
  {
    title: "Down the first column: nodes 1 to 9",
    body: "Start at the top left and follow the arrow down.",
    image: "quick-fill-1",
  },
  {
    title: "Back up: nodes 18 to 10",
    body: "Start from the bottom of the next column, node 18, and go up to 10.",
    image: "quick-fill-2",
  },
  {
    title: "Down again: nodes 19 to 27",
    body: "The third column goes down, like the first.",
    image: "quick-fill-3",
  },
  {
    title: "Back up: nodes 36 to 28",
    body: "The fourth column goes up, from 36 to 28.",
    image: "quick-fill-4",
  },
  {
    title: "The islands: 40-42, 37-39, 43-45",
    body: "First the left island (40 to 42), then the right one (37 to 39), then the centre one (43 to 45).",
    image: "quick-fill-5",
  },
  {
    title: "The diamond and the boss",
    body: "Left column of the diamond (46, 48), then the right column (47, 49), and last the boss, node 50.",
    image: "quick-fill-7",
  },
  {
    title: "Type the name, tap the result",
    body: "Punctuation and spaces do not matter: modok finds M.O.D.O.K. and spiderwoman finds Spider-Woman. Tap the champion and you are on the next node.",
  },
  {
    title: "Fix a mistake",
    body: "Use the arrows at the bottom to go back or forward, or the eraser to empty a node. While the search is empty, the numbers at the top jump to any node. A red node has a champion that appears twice.",
  },
  {
    title: "Save the battlegroup",
    body: "Tap Save. If you close without saving, the app asks first, and your picks stay on this device until you save.",
  },
];
