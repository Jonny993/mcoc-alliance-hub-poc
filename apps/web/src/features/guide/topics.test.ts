import { describe, expect, it } from "vitest";

import { guideFor, guideTopics, hasTopic, type GuideRole } from "./content";
import { guideHref, tourForTopic, type GuideTopicId } from "./topics";

const asked: GuideTopicId[] = [
  "roster",
  "defense",
  "war",
  "champions",
  "relics",
  "settings",
  "videos",
];
const officerAsked: GuideTopicId[] = ["members", "season", "game-settings"];

const roles: GuideRole[] = ["member", "officer", "admin"];

describe("guide topics", () => {
  it("has a topic for every screen a member can ask for", () => {
    for (const id of asked) expect(hasTopic("member", id)).toBe(true);
  });

  it("keeps the officer sections away from members", () => {
    for (const id of officerAsked) {
      expect(hasTopic("member", id)).toBe(false);
      expect(hasTopic("officer", id)).toBe(true);
    }
    expect(hasTopic("officer", "alliance-settings")).toBe(false);
    expect(hasTopic("admin", "alliance-settings")).toBe(true);
    expect(hasTopic("officer", "activity")).toBe(false);
    expect(hasTopic("admin", "activity")).toBe(true);
  });

  it("shows each role more than the one before", () => {
    const steps = roles.map((role) =>
      guideFor(role).reduce((total, topic) => total + topic.steps.length, 0),
    );
    expect(steps[0]).toBeLessThan(steps[1] ?? 0);
    expect(steps[1]).toBeLessThan(steps[2] ?? 0);
  });

  it("keeps the war fights of members apart from the officer's tools", () => {
    const war = (role: GuideRole) => guideFor(role).find((topic) => topic.id === "war");
    expect(war("member")?.steps.some((step) => "tutorial" in step)).toBe(false);
    expect(war("officer")?.steps.some((step) => "tutorial" in step)).toBe(true);
  });

  it("has the roster screenshots tutorial once, in the roster topic", () => {
    const withTutorial = guideTopics.filter((topic) =>
      topic.steps.some((step) => "tutorial" in step && step.tutorial === "battle-deck"),
    );
    expect(withTutorial.map((topic) => topic.id)).toEqual(["roster"]);
  });

  it("has unique ids", () => {
    const ids = guideTopics.map((topic) => topic.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("links to the guide with the topic", () => {
    expect(guideHref("war")).toBe("/guide?topic=war");
  });

  it("starts a tour for every topic: its own, or the one of Settings for install and notifications", () => {
    expect(tourForTopic("war")).toBe("war");
    expect(tourForTopic("start")).toBe("settings");
    expect(tourForTopic("notifications")).toBe("settings");
    for (const topic of guideTopics) expect(tourForTopic(topic.id)).toBeDefined();
  });
});
