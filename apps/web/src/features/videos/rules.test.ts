import { describe, expect, it } from "vitest";

import { groupByDefender, searchedNode, searchVideos } from "./rules";
import type { VideoChampion, VideoView } from "./types";

const champion = (id: number, name: string): VideoChampion => ({
  id,
  name,
  championClass: "mystic",
  portraitUrl: "",
  imageUrl: null,
});
const video = (
  id: number,
  defender: VideoChampion,
  counter: VideoChampion,
  node: number,
): VideoView => ({
  id,
  youtubeId: "dQw4w9WgXcQ",
  startSeconds: 0,
  defender,
  counter,
  defenderVersion: { stars: null, rank: null, ascension: null },
  counterVersion: { stars: null, rank: null, ascension: null },
  node,
  seasonNumber: 72,
  tier: null,
  description: "",
  addedByName: "",
  createdAt: "2027-01-01T00:00:00.000Z",
  warId: null,
  canRemove: false,
});

const strange = champion(1, "Doctor Strange");
const hulk = champion(2, "Red Hulk");
const hulkling = champion(3, "Hulkling");
const videos = [
  video(1, strange, hulkling, 3),
  video(2, strange, hulkling, 41),
  video(3, hulk, hulkling, 23),
];

describe("searchVideos", () => {
  it("finds 'strange vs hulkling node 3'", () => {
    expect(searchVideos(videos, "strange vs hulkling node 3").map((v) => v.id)).toEqual([1]);
  });
  it("matches a number as the node only", () => {
    expect(searchVideos(videos, "41").map((v) => v.id)).toEqual([2]);
  });
  it("matches the counter too, ignoring case and spaces", () => {
    expect(searchVideos(videos, "HULKLING").map((v) => v.id)).toEqual([1, 2, 3]);
    expect(searchVideos(videos, "docstrange")).toHaveLength(0);
  });
  it("returns everything for an empty search", () => {
    expect(searchVideos(videos, "  ")).toHaveLength(3);
  });
});

describe("groupByDefender", () => {
  it("groups by defender, most videos first, with the nodes", () => {
    const groups = groupByDefender(videos);
    expect(groups.map((g) => g.defender.name)).toEqual(["Doctor Strange", "Red Hulk"]);
    expect(groups[0]?.nodes).toEqual([3, 41]);
  });
});

describe("searchedNode", () => {
  it("finds the one node a search asks for", () => {
    expect(searchedNode("node 46", "")).toBe(46);
    expect(searchedNode("strange", "46")).toBe(46);
    expect(searchedNode("46", "46")).toBe(46);
  });
  it("gives nothing when there is no node or two of them", () => {
    expect(searchedNode("strange", "")).toBeNull();
    expect(searchedNode("3 41", "")).toBeNull();
    expect(searchedNode("3", "41")).toBeNull();
  });
});
