import { isTourId, type TourId } from "./tours";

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
  | "videos"
  | "settings";

export function guideHref(topic: GuideTopicId): string {
  return `/guide?topic=${topic}`;
}

/**
 * The tour that "Show me" starts for a topic. A topic with its own tour starts it; First steps and
 * the notifications topic show the Settings, where the install card and the notification switches are.
 */
export function tourForTopic(topic: string): TourId | undefined {
  if (isTourId(topic)) return topic;
  return topic === "start" || topic === "notifications" ? "settings" : undefined;
}
