import { emptyWarPlanData } from "@mcoc/db/schema";
import { describe, expect, it } from "vitest";

import { nodeInputSchema, readPlanData, withNode } from "./plan-schema";

const base = {
  planId: "1",
  bg: "2",
  node: "50",
  defender: "",
  attacker: "",
  player: "",
  strategy: "",
  videoUrl: "",
};

describe("nodeInputSchema", () => {
  it("reads a full node and trims text", () => {
    expect(
      nodeInputSchema.parse({
        ...base,
        defender: "maestro",
        attacker: "mojo",
        player: " Leobread ",
        strategy: "Bait SP1",
        videoUrl: "https://youtu.be/abc",
      }),
    ).toEqual({
      planId: 1,
      bg: 2,
      node: 50,
      defender: "maestro",
      attacker: "mojo",
      player: "Leobread",
      strategy: "Bait SP1",
      videoUrl: "https://youtu.be/abc",
    });
  });

  it("turns empty fields into nothing", () => {
    expect(nodeInputSchema.parse(base)).toMatchObject({
      defender: undefined,
      player: undefined,
      videoUrl: undefined,
    });
  });

  it("rejects bad input", () => {
    expect(nodeInputSchema.safeParse({ ...base, node: "51" }).success).toBe(false);
    expect(nodeInputSchema.safeParse({ ...base, bg: "4" }).success).toBe(false);
    expect(nodeInputSchema.safeParse({ ...base, defender: "<b>" }).success).toBe(false);
    expect(nodeInputSchema.safeParse({ ...base, videoUrl: "javascript:alert(1)" }).success).toBe(
      false,
    );
    expect(nodeInputSchema.safeParse({ ...base, videoUrl: "http://youtu.be/x" }).success).toBe(
      false,
    );
  });
});

describe("readPlanData", () => {
  it("always returns three battlegroups", () => {
    expect(readPlanData(null)).toEqual({
      bans: [],
      tactic: undefined,
      battlegroups: [{ nodes: {} }, { nodes: {} }, { nodes: {} }],
    });
  });

  it("drops unknown nodes and broken values", () => {
    const data = readPlanData({
      bans: ["hercules", "<x>"],
      battlegroups: [
        { nodes: { "7": { defender: "attuma", player: "IlJoo" }, "99": { defender: "x" } } },
      ],
    });
    expect(data.bans).toEqual([]);
    expect(data.battlegroups[0].nodes).toEqual({ "7": { defender: "attuma", player: "IlJoo" } });
    expect(data.battlegroups[2]).toEqual({ nodes: {} });
  });
});

describe("withNode", () => {
  it("sets and clears a node in one battlegroup", () => {
    const input = nodeInputSchema.parse({
      ...base,
      bg: "1",
      node: "7",
      defender: "attuma",
      player: "IlJoo",
    });
    const set = withNode(emptyWarPlanData(), input);
    expect(set.battlegroups[0].nodes["7"]).toEqual({ defender: "attuma", player: "IlJoo" });
    expect(set.battlegroups[1].nodes).toEqual({});

    const cleared = withNode(set, nodeInputSchema.parse({ ...base, bg: "1", node: "7" }));
    expect(cleared.battlegroups[0].nodes["7"]).toBeUndefined();
  });
});
