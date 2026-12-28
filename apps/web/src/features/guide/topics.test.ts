import { describe, expect, it } from "vitest";

import { guideTopics } from "./content";
import { audienceFor, guideHref, type GuideTopicId } from "./topics";

const asked: GuideTopicId[] = ["roster", "defense", "war", "champions"];

describe("guide topics", () => {
  it("has a topic for every screen that asks for one", () => {
    for (const id of asked) {
      expect(guideTopics.member.some((topic) => topic.id === id)).toBe(true);
    }
  });

  it("opens the member tab for the topics only members have", () => {
    expect(audienceFor("roster", "officer")).toBe("member");
    expect(audienceFor("champions", "officer")).toBe("member");
    expect(audienceFor("war", "officer")).toBe("officer");
    expect(audienceFor(undefined, "officer")).toBe("officer");
  });

  it("links to the guide with the topic", () => {
    expect(guideHref("war")).toBe("/guide?topic=war");
  });
});
