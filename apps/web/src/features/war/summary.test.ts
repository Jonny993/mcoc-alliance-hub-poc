import { describe, expect, it } from "vitest";

import { summarizeBattlegroup } from "./summary";

describe("summarizeBattlegroup", () => {
  it("groups fights by player with path and attackers", () => {
    const summary = summarizeBattlegroup({
      nodes: {
        "32": { defender: "rhino", player: "IlJoo", attacker: "mojo" },
        "7": { defender: "attuma", player: "IlJoo", attacker: "mojo" },
        "16": { defender: "lizard", player: "iljoo", attacker: "photon" },
        "50": { defender: "maestro" },
        "1": { player: "Xawhi" },
      },
    });
    expect(summary.defenders).toBe(4);
    expect(summary.unassigned).toEqual([50]);
    expect(summary.complete).toBe(false);
    expect(summary.players).toEqual([
      { name: "IlJoo", nodes: [7, 16, 32], path: "Path 7/5", attackers: ["mojo", "photon"] },
      { name: "Xawhi", nodes: [1], path: "Path 1/–", attackers: [] },
    ]);
  });

  it("is complete when every defender has a player", () => {
    expect(
      summarizeBattlegroup({ nodes: { "50": { defender: "maestro", player: "Leobread" } } })
        .complete,
    ).toBe(true);
    expect(summarizeBattlegroup({ nodes: {} }).complete).toBe(false);
  });
});
