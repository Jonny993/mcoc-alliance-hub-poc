import { describe, expect, it } from "vitest";

import {
  banSlotsLeft,
  duplicateChampionIds,
  memberIsFull,
  pickableChampions,
  placedChampionIdsOf,
  placedPerMember,
  uniqueCount,
} from "./rules";
import type { BanView, DefenderView, OwnedChampion } from "./types";

const owned = (championId: number, name: string, stars: number, rank: number): OwnedChampion => ({
  championId,
  name,
  championClass: "mystic",
  portraitUrl: "",
  imageUrl: null,
  stars,
  rank,
});

const defender = (node: number, memberId: number, championId: number): DefenderView => ({
  battlegroup: 1,
  node,
  memberId,
  memberName: `m${memberId}`,
  championId,
  name: `c${championId}`,
  championClass: "mystic",
  portraitUrl: "",
  imageUrl: null,
  stars: 7,
});

describe("pickableChampions", () => {
  const roster = [
    owned(1, "Vision", 6, 5),
    owned(1, "Vision", 7, 3),
    owned(2, "Hulk", 7, 5),
    owned(3, "Abomination", 7, 3),
  ];

  it("keeps only the highest rarity of a champion", () => {
    const vision = pickableChampions(roster, new Set()).filter((c) => c.championId === 1);
    expect(vision).toHaveLength(1);
    expect(vision[0]?.stars).toBe(7);
  });

  it("sorts by rarity, then rank, then name", () => {
    expect(pickableChampions(roster, new Set()).map((c) => c.name)).toEqual([
      "Hulk",
      "Abomination",
      "Vision",
    ]);
  });

  it("hides champions already on defense, whatever their rarity", () => {
    expect(pickableChampions(roster, new Set([1])).map((c) => c.championId)).toEqual([2, 3]);
  });

  it("keeps the champion of the node being edited", () => {
    expect(pickableChampions(roster, new Set([1]), 1).map((c) => c.championId)).toContain(1);
  });
});

describe("defense checks", () => {
  const defenders = [defender(1, 10, 1), defender(2, 10, 2), defender(3, 11, 1)];

  it("finds duplicates in a battlegroup", () => {
    expect([...duplicateChampionIds(defenders)]).toEqual([1]);
    expect(uniqueCount(defenders)).toBe(2);
  });

  it("counts defenders per member and lists a member's champions", () => {
    expect(placedPerMember(defenders).get(10)).toBe(2);
    expect([...placedChampionIdsOf(defenders, 10)].sort()).toEqual([1, 2]);
    expect([...placedChampionIdsOf(defenders, 10, 1)]).toEqual([2]);
  });

  it("stops at five defenders per member, except on a node they already hold", () => {
    expect(memberIsFull(5, false)).toBe(true);
    expect(memberIsFull(5, true)).toBe(false);
    expect(memberIsFull(4, false)).toBe(false);
  });

  it("counts the ban slots left: two fixed and five chosen", () => {
    const ban = (championId: number, fixed: boolean): BanView => ({
      championId,
      name: "",
      championClass: "tech",
      portraitUrl: "",
      imageUrl: null,
      fixed,
    });
    const bans = [ban(1, true), ban(2, false), ban(3, false)];
    expect(banSlotsLeft(bans, true)).toBe(1);
    expect(banSlotsLeft(bans, false)).toBe(3);
  });
});
