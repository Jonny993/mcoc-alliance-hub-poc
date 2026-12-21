import type { NodeReading } from "@mcoc/war-video";
import { describe, expect, it } from "vitest";

import {
  defendersPayload,
  duplicateNodes,
  orderByAttention,
  summarizeVideo,
  toVideoRows,
} from "./review";

function reading(node: number, state: NodeReading["state"], ...ids: number[]): NodeReading {
  return {
    node,
    state,
    candidates: ids.map((id, i) => ({ id: String(id), score: 0.9 - i * 0.1 })),
    sightings: 5,
    preview: null,
    previewFrame: null,
  };
}

describe("toVideoRows", () => {
  const rows = toVideoRows(
    [reading(15, "sure", 7, 8, 9), reading(20, "doubt", 4, 5), reading(30, "missing")],
    new Map([[15, 7]]),
    new Map([[15, "data:x"]]),
  );

  it("has one row for each of the 50 nodes", () => {
    expect(rows).toHaveLength(50);
    expect(rows.map((r) => r.node)).toEqual(Array.from({ length: 50 }, (_, i) => i + 1));
  });

  it("starts a read node on its best guess and keeps the others as suggestions", () => {
    const sure = rows[14]!;
    expect(sure.chosen).toBe(7);
    expect(sure.suggestions).toEqual([7, 8, 9]);
    expect(sure.existing).toBe(7);
    expect(sure.picture).toBe("data:x");
    expect(rows[19]!.state).toBe("doubt");
  });

  it("leaves unread nodes empty and red", () => {
    expect(rows[29]!.chosen).toBeNull();
    expect(rows[29]!.state).toBe("missing");
    expect(rows[0]!.state).toBe("missing");
    expect(rows[0]!.sightings).toBe(0);
  });
});

describe("orderByAttention", () => {
  it("puts red first, then violet, then the sure ones", () => {
    const rows = toVideoRows(
      [reading(1, "sure", 1), reading(2, "doubt", 2), reading(3, "missing")],
      new Map(),
      new Map(),
    );
    const order = orderByAttention(rows).map((r) => r.node);
    expect(order.indexOf(3)).toBeLessThan(order.indexOf(2));
    expect(order.indexOf(2)).toBeLessThan(order.indexOf(1));
    // Nodes nobody read are red too, in node order.
    expect(order.slice(0, 3)).toEqual([3, 4, 5]);
  });
});

describe("duplicateNodes", () => {
  it("lists the nodes that share a champion", () => {
    const rows = toVideoRows(
      [reading(1, "sure", 5), reading(2, "sure", 5), reading(3, "sure", 6)],
      new Map(),
      new Map(),
    );
    const duplicates = duplicateNodes(rows);
    expect(duplicates.get(1)).toEqual([1, 2]);
    expect(duplicates.get(2)).toEqual([1, 2]);
    expect(duplicates.has(3)).toBe(false);
  });
});

describe("summarizeVideo / defendersPayload", () => {
  const rows = toVideoRows(
    [reading(1, "sure", 5), reading(2, "sure", 6), reading(3, "missing")],
    new Map([
      [1, 5],
      [2, 9],
    ]),
    new Map(),
  );

  it("counts what will be saved, left empty and replaced", () => {
    expect(summarizeVideo(rows)).toEqual({ toSave: 2, empty: 48, replaced: 1 });
  });

  it("saves only the nodes with a champion", () => {
    expect(JSON.parse(defendersPayload(rows))).toEqual([
      { node: 1, championId: 5 },
      { node: 2, championId: 6 },
    ]);
  });
});
