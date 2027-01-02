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
        title: "Turn on notifications",
        body: "Right after installing, open Settings, find Notifications, switch on This device and tap Allow. On iPhone and iPad they arrive only in the app on your Home Screen. The topic Turn on notifications has every step.",
      },
      {
        title: "Find your way around",
        body: "On a phone, Roster, Defense, War and Settings are in the bar at the bottom; everything else is under More. On larger screens everything is in the menu on the left. After a link between sections, the arrow at the top takes you back.",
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
        title: "Ask for help on any screen",
        body: "The ? beside a title opens this guide at that screen. Show me, on a topic here, starts a short tour on the screen itself.",
      },
      {
        from: "officer",
        title: "Your tools are in the Admin group",
        body: "Under More, or in the menu on the side, Members & invites and War season are for officers. Game settings is there too, and Alliance settings only for the Admin.",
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
        body: "Add champion(s), then Add one by hand. Search the champion, choose stars, rank, signature level and ascension, and save. If you already have that champion, a notice says so and shows the other stars you own.",
      },
      {
        title: "Verify estimated values",
        body: "A question mark means a value was estimated. Tap the champion and Verify to confirm or correct it. Values you typed always win over a later import.",
      },
      {
        title: "Change or remove a champion",
        body: "Tap a champion you already have to change or remove it. The same champion at different stars is a separate entry. The bin at the top removes the whole roster, after you confirm.",
      },
      {
        title: "Filters and sorting",
        body: "Filter by stars, rank or class: nothing is filtered when the page opens, and only values you own are offered. Sort by prestige (PI) or by name. The default order is stars, rank, ascension, then signature.",
      },
      {
        title: "From a champion to its relics",
        body: "Open a champion in your roster and tap the relic recommended for it to see that relic in Relics. The back arrow brings you back to the roster.",
      },
      {
        title: "Your prestige",
        body: "The prestige of a player is the average of their 30 highest-prestige champions, each counted once at its best version. Relics are not counted.",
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
        body: "Under What to receive there is one switch for each kind: the attack plan, the defense plan and the attack reminder. Everything is also in the list under the bell, where you can swipe a notice away.",
      },
      {
        title: "More than one alliance",
        body: "Notices name the alliance they come from. Under Alliances you can mute one alliance and keep the others.",
      },
      {
        title: "If they are blocked",
        body: "Your phone does not ask twice. Allow them in the settings of your phone or browser, under the notifications of MCOC Hub.",
      },
      {
        from: "officer",
        title: "Tell the players",
        body: "On Defense and War, Notify the players sends the plan of a battlegroup to the people in it, and tells you who read it. Players without a linked account or who muted it are listed.",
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
        body: "Tap a node to see the champion, the player and what the node does, which helps when you do not remember it. Then place your defenders on the same nodes in the game.",
      },
      {
        title: "Export the defense",
        body: "Export makes an image of the map, or of the list of players with their champions, that you can keep or send. It works once the defenders are placed.",
      },
      {
        from: "officer",
        title: "Place the defenders",
        body: "Tap a node and search the champion: under its name you see every player who owns it, with their stats and how many defenders they have placed. Tap a player to place it. Players who already have five are greyed, and a champion with several stars shows its highest.",
      },
      {
        from: "officer",
        title: "Watch the red champions",
        body: "A champion placed twice in a battlegroup is shown in red and costs diversity points: 50 different champions per battlegroup is the goal. Saving asks you to confirm.",
      },
      {
        from: "officer",
        title: "Share it",
        body: "Export makes an image of the map, or of the list of players, to send to the group. The bell, Notify the players, sends the plan to their phones and shows who has read it.",
      },
      {
        from: "officer",
        title: "Start over",
        body: "Clear BG empties the battlegroup you are on: all its defenders are removed from the map and the other groups are not touched. It asks you to confirm.",
      },
      {
        from: "officer",
        title: "When somebody changes battlegroup",
        body: "Their defenders are removed from the old map when the next war opens, with a warning. Assign the new ones before that war starts.",
      },
      {
        from: "officer",
        title: "Past seasons",
        body: "The defense belongs to a season. Open a past one from War season to see what you had then.",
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
        title: "Your fights, deaths and export",
        body: "Tap your name in the player list to see your path and your nodes, and the champions you have to bring. You can copy your own nodes, export the map or the assignments as an image, see the deaths of the battlegroup, and use Show nodes without player to see the nodes nobody has yet.",
      },
      {
        title: "Say if you joined the attack",
        body: "When the attack starts the app asks Did you join the attack? Answer, and tap another answer to change it. The time left in the attack is shown. If you have not answered, a reminder comes two hours before the end.",
      },
      {
        title: "Past wars",
        body: "Pick an earlier war at the top to read it. Closed wars cannot be edited, but you can still copy the nodes.",
      },
      {
        from: "officer",
        title: "Wars open by themselves",
        body: "A war opens from the game calendar at matchmaking. The attack counts as started an hour after matchmaking. In the war's Settings set the tier, the opposing alliance and its tag, the bans, and the day and time the attack ends. You type the time left as the game shows it, like 1d 6:38.",
      },
      {
        from: "officer",
        title: "Bans",
        body: "Fixed bans come with the tier. Add the champions banned by the opponent, and mark the ones that bans never affect. Banned champions are not offered as attackers.",
      },
      {
        from: "officer",
        title: "Enter the enemy defenders",
        body: "Quick fill goes through the nodes one after the other, with the keyboard open. On a phone you see the list of nodes. Nothing is saved until you tap Save.",
      },
      { from: "officer", tutorial: "quick-fill" },
      {
        from: "officer",
        title: "Assign the fights",
        body: "Tap a node and search the attacker: under its name you see the players who can bring it, those who already have it in their team first. Tap a player to choose champion and player at once, or tap the champion for no player yet; the plus or pencil button under the attacker reopens the list later, with the champion already selected. Then write the fight strategy. A route that breaks the rules is shown red and counted at the top, but it is not blocked. Show nodes without player puts the focus on the map on the nodes that nobody has been assigned to yet.",
      },
      {
        from: "officer",
        title: "Who brings which champions",
        body: "Tap the pencil on a player to add the champions they bring, even for a node you have not chosen yet, for example for the synergies. The champions offered are only those the player owns that are not already placed on defense and not banned, and a champion already in the node counts in the team by itself.",
      },
      {
        from: "officer",
        title: "Deaths",
        body: "On the Attack info of a node write the deaths and with which champion. Deaths is the total of the battlegroup; Counting is what really costs, because each node has three attack bonuses and only three deaths per node count.",
      },
      {
        from: "officer",
        title: "Tell the players and start over",
        body: "The bell, Notify the players, sends the attack plan of the battlegroup and shows who has read it. Clear BG removes the opposing defenders, attackers, teams and notes of that battlegroup after you confirm; the other groups are not touched.",
      },
      {
        from: "officer",
        title: "The champions a player brings",
        body: "The pencil on a player card sets the champions they bring, usually three, even without a node. Players who already bring champions come first in the list.",
      },
      {
        from: "officer",
        title: "Use the suggested counters",
        body: "On a node, Suggested counters lists who in the alliance owns a champion that beats the defender, from past fights without deaths. Champions already on the defense are never offered.",
      },
      {
        from: "officer",
        title: "Record deaths and the result",
        body: "Attack info on a node holds the deaths: each node has three attack bonuses and any death loses one. Per battlegroup the app shows Deaths and Counting. Set the war result when it ends; it also tunes the counters.",
      },
      {
        from: "officer",
        title: "See who joined",
        body: "Joined lists who answered Yes, who said Not yet and who did not answer. Players with no linked account are marked.",
      },
      {
        from: "officer",
        title: "Share the plan",
        body: "Export makes an image of the map or of the players and their assignments. Notify the players sends the attack plan to their phones.",
      },
      {
        from: "officer",
        title: "Closed wars",
        body: "Opening the next war closes the previous one: it stays readable but cannot be edited. Reopen brings it back, for deaths or the result entered late. Each war keeps the battlegroups as they were when it opened.",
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
        body: "Tap the link button on a player's row and send that link only to them. It works once, and whoever accepts it becomes that player. Revoke invite stops it at once.",
      },
      {
        title: "Or share an alliance link",
        body: "In the Invites tab, create an alliance (general) link. Whoever opens it signs in and then waits under Waiting to be linked until an officer lets them in by linking them to a player. A personal link is different: it is made for one player, and whoever opens it signs in and is in at once, as that player.",
      },
      {
        title: "A person with more than one player",
        body: "Somebody may play more than one game account in the same alliance. Link the first player as usual, then open the menu of the other player and choose Alt account of…, then pick the first one: one sign-in now plays both. Only officers and the Admin can do it, an account has up to 3 players in an alliance, and you cannot add a player to your own account. A player with no account is the only one that can be added: one that already has an account cannot be linked to a second one.",
      },
      {
        title: "Players of one person",
        body: "They sit together under a colored bar, one under the other, with One person and how many players are in this battlegroup. When the person has more players in another battlegroup, the link next to it opens them. A single row says Same person as and the name.",
      },
      {
        title: "Roles and battlegroups",
        body: "Open a player to change their battlegroup or make them an officer. Officers manage everything in the alliance except renaming or deleting it, and they cannot remove officers they did not appoint.",
      },
      {
        title: "Unlink or remove",
        body: "Unlink account takes the account off that player: the player stays and the account goes back to Waiting to be linked. Remove account, in the Invites tab, takes the account out of the alliance and unlinks all its players, and it needs a new invite to come back. Removing a player keeps their name on past wars and nodes. Only the Admin sees the Disabled tab, where a player can be brought back.",
      },
      {
        title: "Copy players to another alliance",
        body: "Copy player, or Copy players, copies the list to another alliance of yours, when it has room. Pick what to copy in the dialog.",
      },
      {
        title: "Import and export",
        body: "Import and export moves the list of players in and out as a file, handy to start a new alliance.",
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
        body: "Seasons and their wars come from the game calendar and are the same for every alliance. Open War season to see the current one, its dates and how many wars it has.",
      },
      {
        title: "Choose the wars you play",
        body: "Under Wars we play, switch Season wars and Off season wars on or off. With a kind on, its wars open by themselves at matchmaking. With it off they are not opened by themselves, but you can still open one by hand from War. A change applies from the next war. Only officers can change it; members see it read only.",
      },
      {
        title: "If the number is wrong",
        body: "A red notice means the calendar is ahead of the season name. Wars do not open by themselves until the Admin fixes the number.",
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
        body: "In War calendar pick the period: its attack and defense globals and the champions banned in each tier are set there. War season links here.",
      },
      {
        from: "admin",
        title: "Dates and limits",
        body: "Only the Admin changes the dates of a period and the highest ascension of each rarity: 4★ to 6★ champions and 7★ champions.",
      },
    ],
  },
  {
    id: "alliance-settings",
    title: "Alliance settings",
    from: "admin",
    steps: [
      {
        title: "The dashboard",
        body: "The dashboard lists every alliance. Add alliance asks for the name and the tag; the tag becomes the address of its pages.",
      },
      {
        title: "Rename or archive",
        body: "Alliance settings renames an alliance or deletes it. A deleted alliance is only archived: it moves to Deleted alliances on the dashboard, where it can be restored.",
      },
      {
        title: "Who can come in",
        body: "Invites and officers are managed in Members & invites of each alliance. Officers do everything there except renaming or deleting the alliance.",
      },
    ],
  },
  {
    id: "activity",
    title: "Activities",
    from: "admin",
    steps: [
      {
        title: "Where it is",
        body: "Activities is in the Admin group and only the Admin sees it. It shows who does what, when and where.",
      },
      {
        title: "Who is online",
        body: "Online now lists people seen in the last five minutes, with their device. Last seen shows the others; tap a person to filter the log.",
      },
      {
        title: "Visits and changes",
        body: "A visit is a section somebody opened. A change is something they saved: members and invites, alliances, game settings, roster removals, and wars or defense when they are opened, closed, deleted or given a result.",
      },
      {
        title: "Filter and refresh",
        body: "Filter by person, section or alliance. The log opens on your current alliance; All alliances shows everything. It never updates by itself, so tap Refresh for the latest.",
      },
      {
        title: "How long it is kept",
        body: "Entries older than 90 days are deleted.",
      },
    ],
  },
  {
    id: "videos",
    title: "Fight videos",
    steps: [
      {
        title: "Open Fight videos",
        body: "On a phone it is under More. On larger screens it is in the menu on the side.",
      },
      {
        title: "Find a defender",
        body: "The screen lists the defenders that have videos. Type in the search, for example strange hulkling node 3, or tap Filters for the season, tier, node and class. Reset clears both. Tap a defender to open its videos.",
      },
      {
        title: "Pick a node and watch",
        body: "A defender can stand on different nodes: choose one in the field under its name. If you searched for a node, the page opens on it. Tap the play button to watch; on an iPhone it opens full screen, and the small button on the picture plays it in the page. Notes, when there are any, are under the names.",
      },
      {
        title: "Add a video",
        body: "Tap Add video, paste a public YouTube link, choose the defender, the counter and the node. Season, tier and notes are optional. Everybody in the alliance can add videos.",
      },
      {
        title: "Change or remove",
        body: "You can edit or remove the videos you added. The link stays as it was when you edit. Removing asks you to confirm.",
      },
      {
        from: "officer",
        title: "Officers",
        body: "Officers can edit or remove every video of the alliance, whoever added it.",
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
        body: "Type a name, or tap a class to narrow the list. Punctuation and spaces do not matter. Sort by prestige or by name.",
      },
      {
        title: "Open the details",
        body: "Tap a champion for stats, abilities, synergies, immunities and how to play it. The chips near the top jump to a part. The arrows at the top go to the previous and next champion; the back arrow returns to the list. The relics recommended for the champion open the relic details.",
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
        body: "Narrow the list by class, type and runes. Tap a relic for its stats; from there you can open the champions it is recommended for.",
      },
    ],
  },
  {
    id: "settings",
    title: "Settings",
    steps: [
      {
        title: "Look and feel",
        body: "Pick a theme: Cosmic Arena, Command Center or Clean Ops, each light or dark.",
      },
      {
        title: "Playing as",
        body: "If your account plays more than one player in the alliance, Playing as lists them: tap one to switch. On a larger screen tap your name at the bottom of the menu. The notifications of every player keep coming, with the name of the player in the title, and tapping one opens the app as that player.",
      },
      {
        title: "Test as player",
        from: "admin",
        body: "The Admin has a Test switch below the name: the app then shows only what the player you play as can do, to see what a member sees. Back to Admin turns it off.",
      },
      {
        title: "Install and notifications",
        body: "How to install and the notification switches are in Settings too.",
      },
      {
        title: "Sign-in methods",
        body: "Link another way to sign in, such as Google, Discord, Telegram or LINE, so you can always get back in.",
      },
      {
        title: "About",
        body: "At the bottom you find the version of the app and where the game data comes from.",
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
