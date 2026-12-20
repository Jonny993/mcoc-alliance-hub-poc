import { describe, expect, it } from "vitest";

import {
  hasGlobal,
  nextSeasonSuggestions,
  duplicateChampionIds,
  memberIsFull,
  pickableChampions,
  planAutoFill,
  placedChampionIdsOf,
  planImport,
  placedPerMember,
  uniqueCount,
} from "./rules";
import { exportName } from "./types";
import type { DefenderView, OwnedChampion } from "./types";

const owned = (championId: number, name: string, stars: number, rank: number): OwnedChampion => ({
  championId,
  name,
  championClass: "mystic",
  portraitUrl: "",
  imageUrl: null,
  stars,
  rank,
  signature: 0,
  ascension: 0,
  tags: [],
});

const defender = (node: number, memberId: number, championId: number): DefenderView => ({
  battlegroup: 1,
  node,
  memberId,
  memberName: `m${memberId}`,
  telegramName: null,
  championId,
  name: `c${championId}`,
  championClass: "mystic",
  portraitUrl: "",
  imageUrl: null,
  stars: 7,
  rank: 5,
  signature: 0,
  ascension: 0,
  tags: [],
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
});

describe("globals and seasons", () => {
  it("matches the global tag ignoring case, spaces and #", () => {
    const global = { name: "Genesis", tag: "#Genesis 2026", championIds: [], lines: [] };
    expect(hasGlobal({ championId: 1, tags: ["Mystic", "genesis2026"] }, global)).toBe(true);
    expect(hasGlobal({ championId: 1, tags: ["Mystic"] }, global)).toBe(false);
    expect(hasGlobal({ championId: 1, tags: ["Mystic"] }, undefined)).toBe(false);
    expect(
      hasGlobal(
        { championId: 1, tags: ["x"] },
        { name: "", tag: " # ", championIds: [], lines: [] },
      ),
    ).toBe(false);
    // A champion picked by hand gets it with or without the tag.
    const picked = { ...global, tag: "", championIds: [7] };
    expect(hasGlobal({ championId: 7, tags: [] }, picked)).toBe(true);
    expect(hasGlobal({ championId: 8, tags: [] }, picked)).toBe(false);
  });

  it("suggests either kind for the first one, then the off season and the next season", () => {
    expect(nextSeasonSuggestions(undefined)).toEqual([
      { kind: "season", number: 1 },
      { kind: "off_season", number: 1 },
    ]);
    expect(nextSeasonSuggestions({ kind: "season", number: 72 })).toEqual([
      { kind: "off_season", number: 72 },
      { kind: "season", number: 73 },
    ]);
    expect(nextSeasonSuggestions({ kind: "off_season", number: 72 })).toEqual([
      { kind: "season", number: 73 },
    ]);
  });
});

describe("planImport", () => {
  const members = [
    { id: 1, battlegroup: 1 },
    { id: 2, battlegroup: 2 },
  ];
  const candidate = (node: number, memberId: number, championId: number, battlegroup = 1) => ({
    battlegroup,
    node,
    memberId,
    championId,
    stars: 7,
  });
  const ownsAll = () => true;

  it("accepts defenders that are still valid", () => {
    const plan = planImport([candidate(1, 1, 10), candidate(2, 2, 20, 2)], members, ownsAll);
    expect(plan.accepted).toHaveLength(2);
    expect(plan.skipped).toHaveLength(0);
  });

  it("skips a member who moved battlegroup or left", () => {
    const plan = planImport([candidate(1, 2, 20, 1), candidate(2, 9, 30)], members, ownsAll);
    expect(plan.accepted).toHaveLength(0);
    expect(plan.skipped).toHaveLength(2);
  });

  it("skips a champion the member no longer owns at those stars", () => {
    const plan = planImport(
      [candidate(1, 1, 10), candidate(2, 1, 11)],
      members,
      (_m, champion) => champion !== 11,
    );
    expect(plan.accepted.map((c) => c.championId)).toEqual([10]);
  });

  it("keeps at most five per member, lowest nodes first, and no champion twice", () => {
    const many = [10, 11, 12, 13, 14, 15, 10].map((championId, i) =>
      candidate(i + 1, 1, championId),
    );
    const plan = planImport(many.reverse(), members, ownsAll);
    expect(plan.accepted.map((c) => c.node)).toEqual([1, 2, 3, 4, 5]);
    expect(plan.skipped.map((c) => c.node)).toEqual([6, 7]);
  });
});

describe("planAutoFill", () => {
  const roster = (...ids: number[]) => ids.map((id) => owned(id, `c${id}`, 7, 5));
  const nodes = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

  it("gives each member at most five champions, all different on the map", () => {
    const members = [
      { id: 1, roster: roster(...Array.from({ length: 20 }, (_, i) => i + 1)) },
      { id: 2, roster: roster(...Array.from({ length: 20 }, (_, i) => i + 11)) },
    ];
    const plan = planAutoFill(members, [], nodes(50), Math.random);
    expect(plan).toHaveLength(10);
    for (const member of members) {
      expect(plan.filter((p) => p.memberId === member.id)).toHaveLength(5);
    }
    expect(new Set(plan.map((p) => p.championId)).size).toBe(10);
    expect(new Set(plan.map((p) => p.node)).size).toBe(10);
  });

  it("counts what is already placed and never reuses a champion", () => {
    const members = [{ id: 10, roster: roster(1, 2, 3, 4, 5, 6, 7) }];
    const placed = [defender(1, 10, 1), defender(2, 10, 2), defender(3, 10, 3), defender(4, 10, 4)];
    const plan = planAutoFill(members, placed, nodes(50).slice(4));
    expect(plan).toHaveLength(1);
    expect([5, 6, 7]).toContain(plan[0]!.championId);
  });

  it("stops when only duplicates are left, and never exceeds the empty nodes", () => {
    const members = [{ id: 1, roster: roster(1, 2) }];
    const placed = [defender(1, 99, 1)];
    expect(planAutoFill(members, placed, nodes(50))).toHaveLength(1);
    expect(planAutoFill([{ id: 1, roster: roster(1, 2, 3, 4, 5) }], [], [7, 8])).toHaveLength(2);
  });
});

describe("exportName", () => {
  it("shows the Telegram name and falls back to the in-game name", () => {
    expect(exportName({ telegramName: "aegis_tg", memberName: "Aegis" })).toBe("aegis_tg");
    expect(exportName({ telegramName: null, memberName: "Aegis" })).toBe("Aegis");
    expect(exportName({ telegramName: "  ", memberName: "Aegis" })).toBe("Aegis");
  });
});
