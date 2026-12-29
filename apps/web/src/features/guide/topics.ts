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
  | "activity"
  | "settings";

export function guideHref(topic: GuideTopicId): string {
  return `/guide?topic=${topic}`;
}
