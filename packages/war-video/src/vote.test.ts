import { describe, expect, it } from "vitest";

import type { Sighting } from "./types";
import { readingFor, stateOf, voteForNode } from "./vote";

const oval = { x: 0, y: 0, width: 40, score: 1 };
const box = { x: 0, y: 0, width: 60, height: 60 };

function sighting(frame: number, ...candidates: [string, number][]): Sighting {
  return {
    frame,
    oval,
    node: 15,
    portrait: box,
    candidates: candidates.map(([id, score]) => ({ id, score })),
  };
}

describe("voteForNode", () => {
  it("prefers the champion that is near the top in every frame", () => {
    const vote = voteForNode([
      sighting(1, ["zemo", 0.6], ["domino", 0.5]),
      sighting(2, ["zemo", 0.62], ["domino", 0.45]),
      sighting(3, ["domino", 0.58], ["zemo", 0.57]),
    ]);
    expect(vote.candidates[0]!.id).toBe("zemo");
  });

  it("lets a confident frame outweigh a covered one", () => {
    const vote = voteForNode([
      sighting(1, ["zemo", 0.8], ["thing", 0.3]),
      sighting(2, ["thing", 0.31], ["zemo", 0.3]),
    ]);
    expect(vote.candidates[0]!.id).toBe("zemo");
  });

  it("has nothing to say about a node with no card in any frame", () => {
    expect(voteForNode([sighting(1), sighting(2)])).toEqual({ candidates: [], used: 0 });
  });
});

describe("stateOf / readingFor", () => {
  const many = [
    sighting(1, ["zemo", 0.7], ["domino", 0.4]),
    sighting(2, ["zemo", 0.68], ["domino", 0.42]),
    sighting(3, ["zemo", 0.66], ["domino", 0.41]),
  ];

  it("is sure with a clear winner seen in several frames", () => {
    expect(readingFor(15, many).state).toBe("sure");
  });

  it("is in doubt when seen in one frame only", () => {
    expect(readingFor(15, many.slice(0, 1)).state).toBe("doubt");
  });

  it("is in doubt when two champions are close", () => {
    const close = [
      sighting(1, ["zemo", 0.5], ["domino", 0.49]),
      sighting(2, ["zemo", 0.5], ["domino", 0.49]),
      sighting(3, ["zemo", 0.5], ["domino", 0.49]),
    ];
    expect(readingFor(15, close).state).toBe("doubt");
  });

  it("is missing when nothing looks like anything", () => {
    expect(stateOf({ candidates: [{ id: "x", score: 0.1 }], used: 1 }, 5)).toBe("missing");
    expect(readingFor(15, [sighting(1)]).state).toBe("missing");
    expect(readingFor(15, [sighting(1)]).preview).toBeNull();
  });

  it("keeps a preview of the best frame", () => {
    const reading = readingFor(15, many);
    expect(reading.previewFrame).toBe(1);
    expect(reading.sightings).toBe(3);
  });
});
