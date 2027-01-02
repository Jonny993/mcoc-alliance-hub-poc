import { describe, expect, it } from "vitest";

import { isTourId, linkedTours, tourFlag, tourHref, tourIds, tourPath, tourSteps } from "./tours";

describe("tours", () => {
  it("has steps for every screen and role, each with a title and a text", () => {
    for (const id of tourIds) {
      for (const role of ["member", "officer"] as const) {
        const steps = tourSteps(id, role);
        expect(steps.length).toBeGreaterThan(0);
        for (const step of steps) {
          expect(step.target).not.toBe("");
          expect(step.title).not.toBe("");
          expect(step.body).not.toBe("");
        }
      }
    }
  });

  it("tells officers and members different things where they do different things", () => {
    for (const id of ["roster", "war", "defense", "settings", "videos-defender"] as const) {
      expect(tourSteps(id, "officer")).not.toEqual(tourSteps(id, "member"));
    }
  });

  it("keeps one flag per tour, the roster one being the one of the first release", () => {
    const flags = tourIds.map((id) => tourFlag(id));
    expect(new Set(flags).size).toBe(tourIds.length);
    expect(tourFlag("roster")).toBe("onboarding-tour");
    expect(tourFlag("war", "officer")).toBe("tour-war-officer");
    expect(tourFlag("war", "member")).toBe("tour-war");
    expect(tourFlag("champions", "officer")).toBe("tour-champions-officer");
    expect(tourFlag("roster", "officer")).toBe("tour-roster-officer");
    expect(tourFlag("members", "officer")).toBe("tour-members");
  });

  it("knows its ids and builds the addresses", () => {
    expect(isTourId("war")).toBe(true);
    expect(isTourId("notifications")).toBe(false);
    expect(tourPath("war", "mock")).toBe("/mock/war");
    expect(tourPath("champions", "mock")).toBe("/commons/champions");
    expect(tourPath("alliance-settings", "mock")).toBe("/mock/admin");
    expect(tourPath("activity", "mock")).toBe("/activity");
    expect(tourHref("mock", "defense")).toMatch(/^\/mock\/defense\?tour=\d+$/);
  });

  it("starts the fight page tour again when the Guide shows the list one", () => {
    expect(linkedTours.videos).toEqual(["videos-defender"]);
  });
});
