import type { GuideAudience } from "./content";

/** Parts of the guide a screen can open from its "?": the ids of the topics in `content.ts`. */
export type GuideTopicId = "roster" | "defense" | "war" | "champions";

/** The audience whose tab holds each topic when a screen asks for it. */
const memberOnly: readonly string[] = ["roster", "champions", "start"];

export function guideHref(topic: GuideTopicId): string {
  return `/guide?topic=${topic}`;
}

/** The tab to open: the viewer's own, unless the topic lives only in the member tab. */
export function audienceFor(topic: string | undefined, own: GuideAudience): GuideAudience {
  return topic && memberOnly.includes(topic) ? "member" : own;
}

/** The roster with the tour: each request has its own number, so Back does not restart it. */
export function tourHref(slug: string): string {
  return `/${slug}/roster?tour=${Date.now()}`;
}
