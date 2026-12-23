import { describe, expect, it } from "vitest";

import { championSections } from "./groups";

describe("championSections", () => {
  it("splits tags and abilities into the detail sections", () => {
    expect(
      championSections(
        ["Defensive: Utility", "Hero", "Offensive: Damage Over Time", "Size: S", "X-Men"],
        ["Bulwark", "Inverted Controls Immunity", "Physical Resistance", "Stun"],
      ),
    ).toEqual({
      alignment: ["Hero"],
      size: "S",
      playstyle: ["Defensive: Utility", "Offensive: Damage Over Time"],
      tags: ["X-Men"],
      abilities: ["Bulwark", "Stun"],
      immunities: ["Inverted Controls"],
      resistances: ["Physical"],
    });
  });

  it("handles a champion without tags", () => {
    expect(championSections([], []).size).toBeUndefined();
  });
});
