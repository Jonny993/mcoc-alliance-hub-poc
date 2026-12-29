/** Parts of the guide a screen can open from its "?": the ids of the topics in `content.ts`. */
export type GuideTopicId =
  | "roster"
  | "defense"
  | "war"
  | "champions"
  | "relics"
  | "members"
  | "season"
  | "game-settings"
  | "alliance-settings"
  | "settings";

export function guideHref(topic: GuideTopicId): string {
  return `/guide?topic=${topic}`;
}

/** The roster with the tour: each request has its own number, so Back does not restart it. */
export function tourHref(slug: string): string {
  return `/${slug}/roster?tour=${Date.now()}`;
}
