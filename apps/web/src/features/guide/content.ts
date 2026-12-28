/**
 * All the copy of the guide and of the Battlegrounds Deck tutorial, kept apart from the components so a
 * second language only needs a second file (see the i18n issue, #164).
 */

export interface GuideText {
  title: string;
  body: string;
}

export interface GuideTopic {
  id: string;
  title: string;
  steps: readonly GuideText[];
}

export type GuideAudience = "member" | "officer";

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

/** The guide to notifications, in the Guide section. The panel shown on the phone is shorter. */
const notificationsTopic: GuideTopic = {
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
};

export const guideTopics: Record<GuideAudience, readonly GuideTopic[]> = {
  member: [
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
      ],
    },
    notificationsTopic,
    {
      id: "roster",
      title: "Keep your roster up to date",
      steps: [
        {
          title: "Import your Battlegrounds Deck",
          body: "Tap Roster in the bar at the bottom, then Add champion(s) at the top right, then Import Battlegrounds Deck screenshots. The first time, a short tutorial shows how to take them.",
        },
        {
          title: "Or add one by hand",
          body: "Add champion(s), then Add one by hand. Tap a champion you already have to change or remove it.",
        },
        {
          title: "Verify estimated values",
          body: "A question mark means a value was estimated. Tap Verify to confirm or correct it.",
        },
      ],
    },
    {
      id: "defense",
      title: "Place your defense",
      steps: [
        {
          title: "Open Defense",
          body: "It opens on your battlegroup. Officers choose who places which champion on which node.",
        },
        {
          title: "Find your defenders",
          body: "Tap a node to see the champion, the player and the node effects. Then place your defenders on the same nodes in the game.",
        },
      ],
    },
    {
      id: "war",
      title: "Find your war fights",
      steps: [
        {
          title: "Open War",
          body: "It opens on your battlegroup. Tap your name in the player list to highlight your nodes; Copy fights copies them as text.",
        },
        {
          title: "Read the node before fighting",
          body: "Tap a node for the defender, your attacker, the fight strategy, the video link and the node effects.",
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
  ],
  officer: [
    {
      id: "members",
      title: "Add and invite players",
      steps: [
        {
          title: "Add the players",
          body: "Open Members & invites, pick a battlegroup and add each player with their in-game name.",
        },
        {
          title: "Send each player their link",
          body: "Tap the link button on a player's row and send that link only to them. It works once, and whoever accepts it becomes that player.",
        },
        {
          title: "Or share a general link",
          body: "In the Invites tab, create an invite link. People who accept it appear under Waiting to be linked until you link them to a player.",
        },
      ],
    },
    {
      id: "season",
      title: "Set up the war season",
      steps: [
        {
          title: "Start the season",
          body: "Open War season and start it. A new season copies the defense and the globals of the previous one.",
        },
        {
          title: "Check globals and bans",
          body: "Set the attack and defense globals, their champions and the bans of each tier.",
        },
      ],
    },
    {
      id: "defense",
      title: "Plan the defense",
      steps: [
        {
          title: "Place the defenders",
          body: "Open Defense, pick a battlegroup and tap a node to choose the player and the champion. Fill places the rest at random.",
        },
        {
          title: "Watch the red champions",
          body: "A champion placed twice in a battlegroup is shown in red and costs diversity points.",
        },
        {
          title: "Share it",
          body: "Export makes an image of the map, or of the list of players, to send to the group.",
        },
      ],
    },
    {
      id: "war",
      title: "Run a war",
      steps: [
        {
          title: "Open the war",
          body: "In War, open a new war and choose the tier and the opposing alliance. Settings holds the opponent's bans and the result.",
        },
        {
          title: "Enter the enemy defenders",
          body: "Quick fill goes through the nodes one after the other. Nothing is saved until you tap Save.",
        },
        {
          title: "Assign the fights",
          body: "Tap a node to choose the attacker, the player and the strategy. The pencil on a player card edits the team they bring.",
        },
        {
          title: "Record deaths and the result",
          body: "Use Attack info on a node for deaths, then set the war result. The app uses them to suggest counters.",
        },
      ],
    },
  ],
};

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
