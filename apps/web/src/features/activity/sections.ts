const sectionNames: Record<string, string> = {
  war: "War plan",
  defense: "Defense",
  counters: "Counters",
  videos: "Fight videos",
  roster: "Roster",
  members: "Members",
  stats: "Stats",
  admin: "Alliance settings",
  season: "War season",
  champions: "Champions",
  relics: "Relics",
  "game-settings": "Game settings",
  dashboard: "Dashboard",
  settings: "Settings",
  guide: "Guide",
  notifications: "Notifications",
};

/** The name of a section as the menu shows it. */
export const sectionName = (id: string) => sectionNames[id] ?? id;
