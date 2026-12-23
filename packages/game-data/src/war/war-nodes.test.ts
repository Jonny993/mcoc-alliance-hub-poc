import { describe, expect, it } from "vitest";

import { availableWarTiers, getWarNodes } from "./index";

describe("war nodes", () => {
  it("lists the three tiers", () => {
    expect(availableWarTiers()).toEqual([1, 2, 3]);
  });

  it("uses the tier 1 list as the template for tiers 2 and 3 for now", () => {
    expect(getWarNodes(2)).toBe(getWarNodes(1));
    expect(getWarNodes(3)).toBe(getWarNodes(1));
  });

  describe("tier 1", () => {
    const nodes = getWarNodes(1);

    it("has 50 nodes numbered 1 to 50 in order", () => {
      expect(nodes).toHaveLength(50);
      expect(nodes.map((node) => node.id)).toEqual(Array.from({ length: 50 }, (_, i) => i + 1));
    });

    it("gives every node at least one ability with a title and an effect", () => {
      for (const node of nodes) {
        expect(node.abilities.length, `node ${node.id}`).toBeGreaterThan(0);
        for (const ability of node.abilities) {
          expect(ability.title.trim(), `node ${node.id} title`).not.toBe("");
          expect(ability.effect.trim(), `node ${node.id} effect`).not.toBe("");
        }
      }
    });

    it("has no value still marked as missing", () => {
      const missing = nodes
        .filter((node) => node.abilities.some((ability) => ability.effect.includes("[missing]")))
        .map((node) => node.id);
      expect(missing).toEqual([]);
    });
  });
});
