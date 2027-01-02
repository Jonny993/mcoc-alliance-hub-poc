import {
  attackEnded,
  countingDeaths,
  groupsFrozen,
  inGroups,
  isWarClosed,
  movedWithoutDefense,
} from "./rules";
import { exportTitle } from "./types";
import { describe, expect, it } from "vitest";

import type { OwnedChampion } from "@/features/defense/types";
import { saveWarTeamSchema } from "./schema";

import {
  attackerOptions,
  bannedSet,
  bonusesLeft,
  broughtChampionIds,
  canReach,
  chatMessage,
  cleanCounters,
  pathColumn,
  pathLabel,
  pathRow,
  playerPlans,
  routeConflicts,
  teamFirst,
  attackStartsAt,
  timeLeft,
  remaining,
  timesFromRemaining,
  warAwaitingResult,
  withTeamDraft,
} from "./rules";
import type { ChampionLite, WarNodeView } from "./types";

const lite = (id: number, name = `Champion ${id}`): ChampionLite => ({
  id,
  name,
  championClass: "cosmic",
  portraitUrl: "",
  imageUrl: null,
  tags: [],
});
const owned = (championId: number, stars = 7, rank = 5): OwnedChampion => ({
  championId,
  name: `Champion ${championId}`,
  championClass: "cosmic",
  portraitUrl: "",
  imageUrl: null,
  stars,
  rank,
  signature: 200,
  ascension: 0,
  tags: [],
});
const fight = (node: number, memberId: number, championId: number): WarNodeView => ({
  battlegroup: 1,
  node,
  defender: undefined,
  attacker: {
    memberId,
    memberName: `M${memberId}`,
    telegramName: null,
    champion: lite(championId),
    stars: 7,
    rank: 5,
    signature: 200,
    ascension: 0,
  },
  strategy: "",
  videoUrl: "",
  deaths: [],
});

describe("paths", () => {
  it("reads the column and row of a path node", () => {
    expect([1, 10, 19, 28].map(pathColumn)).toEqual([1, 1, 1, 1]);
    expect([1, 10, 19, 28].map(pathRow)).toEqual([1, 2, 3, 4]);
    expect(pathColumn(20)).toBe(2);
    expect(pathRow(36)).toBe(4);
  });

  it("labels a route by the path of its first node in each sector of the paths", () => {
    expect(pathLabel([1, 10, 20, 29])).toBe("1/2");
    expect(pathLabel([20, 10])).toBe("1/2");
    expect(pathLabel([1, 28, 37, 41, 46])).toBe("1/1");
  });

  it("writes BU for a sector without a node", () => {
    expect(pathLabel([4, 13])).toBe("4/BU");
    expect(pathLabel([4, 13, 37, 41])).toBe("4/BU");
    expect(pathLabel([22, 31])).toBe("BU/4");
    expect(pathLabel([5])).toBe("5/BU");
    expect(pathLabel([37, 50])).toBeUndefined();
  });
});

describe("routeConflicts", () => {
  it("accepts a route that only moves up and switches path", () => {
    expect(routeConflicts([1, 10, 20, 29, 37, 41, 45, 46, 48, 50]).size).toBe(0);
  });

  it("flags two nodes on the same row of the paths", () => {
    expect([...routeConflicts([1, 2, 19])].sort()).toEqual([1, 2]);
  });

  it("flags two nodes on one island", () => {
    expect([...routeConflicts([37, 38, 41])].sort()).toEqual([37, 38]);
  });

  it("flags diamond nodes of both columns, not of one", () => {
    expect(routeConflicts([46, 48, 50]).size).toBe(0);
    expect([...routeConflicts([46, 49]).values()].sort()).toEqual([46, 49]);
  });
});

describe("attackerOptions", () => {
  const base = {
    roster: [owned(1), owned(2), owned(3), owned(4, 6), owned(4, 7)],
    onDefense: new Set<number>(),
    banned: new Set<number>(),
    immune: new Set<number>(),
    brought: new Set<number>(),
    limit: 3,
  };

  it("hides champions on defense and banned champions, and keeps the best rarity", () => {
    const ids = attackerOptions({
      ...base,
      onDefense: new Set([1]),
      banned: new Set([2]),
    });
    expect(ids.map((c) => c.championId).sort()).toEqual([3, 4]);
    expect(ids.find((c) => c.championId === 4)?.stars).toBe(7);
  });

  it("keeps a banned champion that is immune", () => {
    const ids = attackerOptions({ ...base, banned: new Set([2]), immune: new Set([2]) });
    expect(ids.map((c) => c.championId)).toContain(2);
  });

  it("offers only the champions already brought once the limit is reached", () => {
    const ids = attackerOptions({ ...base, brought: new Set([1, 2, 3]) });
    expect(ids.map((c) => c.championId).sort()).toEqual([1, 2, 3]);
  });
});

describe("bannedSet", () => {
  it("joins fixed and war bans and removes the immune", () => {
    expect([...bannedSet([1, 2], [3], [2])].sort()).toEqual([1, 3]);
  });
});

describe("plans and chat message", () => {
  const nodes = [fight(10, 1, 5), fight(1, 1, 5), fight(19, 1, 6), fight(2, 2, 7)];
  const members = [
    { id: 1, name: "Alice", telegramName: "alice_tg" },
    { id: 2, name: "Bob", telegramName: null },
    { id: 3, name: "Cleo", telegramName: null },
  ];

  it("groups the nodes per player and counts distinct champions", () => {
    const plans = playerPlans(members, nodes, 1);
    expect(plans[0]!.nodes.map((n) => n.node)).toEqual([1, 10, 19]);
    expect(plans[0]!.champions).toHaveLength(2);
    expect(plans[0]!.overLimit).toBe(true);
    expect(plans[2]!.nodes).toHaveLength(0);
  });

  it("lists the steps of the paths where a player has no node", () => {
    const plans = playerPlans(members, nodes, 3);
    expect(plans[0]!.missingSteps).toEqual([]);
    expect(plans[1]!.missingSteps).toEqual([2]);
    expect(plans[2]!.missingSteps).toEqual([1, 2]);
  });

  it("writes one block per player with fights, by the in-game name", () => {
    const text = chatMessage({
      title: "ZA · War 1 · BG1",
      banned: ["Hood"],
      plans: playerPlans(members, nodes, 3),
    });
    expect(text.split("\n")).toEqual([
      "ZA · War 1 · BG1",
      "Banned: Hood",
      "",
      "Alice (path 1/1)",
      "Node 1: Champion 5 7★",
      "Node 10: Champion 5 7★",
      "Node 19: Champion 6 7★",
      "",
      "Bob (path 2/BU)",
      "Node 2: Champion 7 7★",
    ]);
  });
});

describe("bonusesLeft", () => {
  it("loses one bonus per death, whoever dies, and stops at zero", () => {
    expect(bonusesLeft([])).toBe(3);
    expect(bonusesLeft([{ championId: 1, deaths: 1 }])).toBe(2);
    expect(
      bonusesLeft([
        { championId: 1, deaths: 2 },
        { championId: 2, deaths: 4 },
      ]),
    ).toBe(0);
  });
});

describe("cleanCounters", () => {
  const fight = { node: 1, defenderId: 2, died: false, currentGlobals: false };

  it("counts the wars without a death and leaves out the champions that died", () => {
    expect(
      cleanCounters([
        { ...fight, warId: 1, championId: 3 },
        { ...fight, warId: 2, championId: 3 },
        { ...fight, warId: 2, championId: 4, died: true },
      ]),
    ).toEqual([{ node: 1, defenderId: 2, championId: 3, wars: 2, currentGlobals: false }]);
  });

  it("puts the counters seen with the current globals first", () => {
    const ids = cleanCounters([
      { ...fight, warId: 1, championId: 3 },
      { ...fight, warId: 2, championId: 3 },
      { ...fight, warId: 3, championId: 4, currentGlobals: true },
    ]).map((counter) => counter.championId);
    expect(ids).toEqual([4, 3]);
  });
});

describe("teamFirst", () => {
  it("puts whoever already brings the champion before the others", () => {
    const node = {
      battlegroup: 1,
      node: 2,
      defender: undefined,
      attacker: {
        memberId: 8,
        memberName: "Ann",
        telegramName: null,
        champion: lite(3),
        stars: 7,
        rank: 5,
        signature: 0,
        ascension: 0,
      },
      strategy: "",
      videoUrl: "",
      deaths: [],
    } satisfies WarNodeView;
    const owners = [{ member: { id: 7 } }, { member: { id: 8 } }];
    expect(teamFirst(owners, [node], 3).map((o) => [o.member.id, o.inTeam])).toEqual([
      [8, true],
      [7, false],
    ]);
  });
});

describe("war teams", () => {
  it("counts a champion brought without a node", () => {
    const teams = { 7: [lite(3)] };
    expect([...broughtChampionIds([], 7, undefined, teams)]).toEqual([3]);
    const [plan] = playerPlans([{ id: 7, name: "Ann", telegramName: null }], [], 3, teams);
    expect(plan?.champions.map((champion) => champion.id)).toEqual([3]);
  });
});

describe("canReach", () => {
  const taken = (node: number): WarNodeView => ({
    battlegroup: 1,
    node,
    defender: undefined,
    attacker: {
      memberId: 8,
      memberName: "Ann",
      telegramName: null,
      champion: lite(3),
      stars: 7,
      rank: 5,
      signature: 0,
      ascension: 0,
    },
    strategy: "",
    videoUrl: "",
    deaths: [],
  });

  it("rules out the same row of the paths and the same island", () => {
    expect(canReach([taken(1)], 8, 5)).toBe(false);
    expect(canReach([taken(37)], 8, 38)).toBe(false);
    expect(canReach([taken(1)], 8, 14)).toBe(true);
    expect(canReach([taken(37)], 8, 40)).toBe(true);
    expect(canReach([taken(1)], 7, 5)).toBe(true);
  });
});

describe("exportTitle", () => {
  const war = { allianceName: "ZA", tier: 2, battlegroup: 1 };

  it("names both alliances, the tier and the battlegroup", () => {
    expect(exportTitle({ ...war, opponent: " Rivals " })).toBe("ZA VS Rivals, Tier 2, BG1 Attack");
  });

  it("leaves the opponent out while it is not set", () => {
    expect(exportTitle({ ...war, opponent: "" })).toBe("ZA, Tier 2, BG1 Attack");
  });
});

describe("countingDeaths", () => {
  it("counts no more than the three bonuses of each node", () => {
    const node = (...deaths: number[]) => ({
      deaths: deaths.map((count, index) => ({ championId: index, deaths: count })),
    });
    expect(countingDeaths([node(18), node(1, 1), node(2, 2), node()])).toBe(3 + 2 + 3);
  });
});

describe("withTeamDraft", () => {
  const lite = (id: number) => ({
    id,
    name: `C${id}`,
    championClass: "tech" as const,
    portraitUrl: "",
    imageUrl: null,
    tags: [],
  });
  const fight = (node: number, memberId: number, championId: number): WarNodeView => ({
    battlegroup: 1,
    node,
    defender: undefined,
    attacker: {
      memberId,
      memberName: "",
      telegramName: null,
      champion: lite(championId),
      stars: 7,
      rank: 5,
      signature: 0,
      ascension: 0,
    },
    strategy: "",
    videoUrl: "",
    deaths: [],
  });

  it("shows the team as it will be saved and leaves other players alone", () => {
    const nodes = [fight(1, 1, 10), fight(2, 2, 10)];
    const teams = { 1: [lite(20)], 2: [lite(30)] };
    const next = withTeamDraft(nodes, teams, 1, { add: [lite(40)], remove: [20], leave: [1, 2] });
    expect(next.nodes.map((n) => n.attacker?.memberId)).toEqual([undefined, 2]);
    expect(next.teams[1]!.map((c) => c.id)).toEqual([40]);
    expect(next.teams[2]).toBe(teams[2]);
  });
});

describe("saveWarTeamSchema", () => {
  const base = {
    warId: "1",
    battlegroup: "2",
    memberId: "3",
    add: "[]",
    remove: "[]",
    leave: "[]",
  };

  it("reads the changes and refuses an empty or broken one", () => {
    expect(saveWarTeamSchema.parse({ ...base, add: "[4,5]", leave: "[12]" })).toMatchObject({
      add: [4, 5],
      remove: [],
      leave: [12],
    });
    expect(saveWarTeamSchema.safeParse(base).success).toBe(false);
    expect(saveWarTeamSchema.safeParse({ ...base, add: "nope" }).success).toBe(false);
    expect(saveWarTeamSchema.safeParse({ ...base, leave: "[51]" }).success).toBe(false);
  });
});

describe("isWarClosed", () => {
  const wars = [{ number: 2 }, { number: 1 }];

  it("closes every war before the latest one", () => {
    expect(isWarClosed({ number: 1, reopened: false }, wars, false)).toBe(true);
    expect(isWarClosed({ number: 2, reopened: false }, wars, false)).toBe(false);
  });

  it("keeps a reopened war open", () => {
    expect(isWarClosed({ number: 1, reopened: true }, wars, false)).toBe(false);
  });

  it("closes every war of a closed season", () => {
    expect(isWarClosed({ number: 2, reopened: true }, wars, true)).toBe(true);
  });
});

describe("inGroups", () => {
  it("puts members where the war has them, and leaves the others where they are", () => {
    const members = [
      { id: 1, battlegroup: 3 },
      { id: 2, battlegroup: 2 },
    ];
    expect(inGroups(members, new Map([[1, 1]])).map((m) => m.battlegroup)).toEqual([1, 2]);
  });
});

describe("movedWithoutDefense", () => {
  const members = [{ id: 1 }, { id: 2 }, { id: 3 }];
  const before = new Map([
    [1, 1],
    [2, 2],
  ]);
  const now = new Map([
    [1, 3],
    [2, 2],
    [3, 1],
  ]);

  it("lists who changed battlegroup, not who stayed or just joined", () => {
    expect(movedWithoutDefense(members, now, before, [])).toEqual([{ id: 1, from: 1, to: 3 }]);
  });

  it("drops them once their five defenders are placed in the new group", () => {
    const placed = Array.from({ length: 5 }, () => ({ memberId: 1, battlegroup: 3 }));
    expect(movedWithoutDefense(members, now, before, placed)).toEqual([]);
  });
});

describe("attack times", () => {
  const now = new Date("2026-12-27T13:33:00Z");

  it("counts down as the game does", () => {
    expect(timeLeft(new Date("2026-12-27T18:15:00Z"), now)).toBe("4:42");
    expect(timeLeft(new Date("2026-12-29T20:11:00Z"), now)).toBe("2d 6:38");
    expect(timeLeft(new Date("2026-12-27T13:50:00Z"), now)).toBe("0:17");
    expect(timeLeft(now, now)).toBeUndefined();
  });

  it("starts an hour after matchmaking unless a time is stored", () => {
    const matchmakingAt = new Date("2026-12-27T21:00:00Z");
    expect(attackStartsAt({ attackStartedAt: null, matchmakingAt })).toEqual(
      new Date("2026-12-27T22:00:00Z"),
    );
    const stored = new Date("2026-12-27T21:30:00Z");
    expect(attackStartsAt({ attackStartedAt: stored, matchmakingAt })).toEqual(stored);
    expect(attackStartsAt({ attackStartedAt: null, matchmakingAt: null })).toBeNull();
  });

  it("takes the end from the time left in the game", () => {
    expect(timesFromRemaining({ attackStartedAt: null }, 4, 42, now)).toEqual({
      attackStartedAt: new Date("2026-12-25T22:15:00Z"),
      attackEndsAt: new Date("2026-12-27T18:15:00Z"),
    });
  });

  it("asks the result of the latest war that ended", () => {
    const war = (number: number, result: string | null, ends: string) => ({
      number,
      result,
      attackEndsAt: new Date(ends),
    });
    const over = war(2, null, "2026-12-27T10:00:00Z");
    const next = war(3, null, "2026-12-28T10:00:00Z");
    expect(warAwaitingResult([next, over], now)).toBe(over);
    expect(warAwaitingResult([war(2, "won", "2026-12-27T10:00:00Z")], now)).toBeUndefined();
  });
});

describe("remaining", () => {
  const now = new Date("2026-12-27T15:00:00Z");
  const after = (ms: number) => new Date(now.getTime() + ms);

  it("keeps what was typed for the seconds after it", () => {
    const typed = 2 * 3_600_000 + 50 * 60_000;
    expect(remaining(after(typed + 900), now)).toEqual({ hours: 2, minutes: 50 });
    expect(remaining(after(typed - 5_000), now)).toEqual({ hours: 2, minutes: 50 });
  });

  it("is nothing once the end has passed, and never zero before it", () => {
    expect(remaining(now, now)).toBeUndefined();
    expect(remaining(after(10_000), now)).toEqual({ hours: 0, minutes: 1 });
  });
});

describe("attackEnded", () => {
  const now = new Date("2027-01-02T20:00:00Z");
  it("is over once the end time has come", () => {
    expect(attackEnded({ attackEndsAt: new Date("2027-01-02T19:15:00Z") }, now)).toBe(true);
    expect(attackEnded({ attackEndsAt: now }, now)).toBe(true);
  });
  it("is not over before it, or without an end time", () => {
    expect(attackEnded({ attackEndsAt: new Date("2027-01-02T21:30:00Z") }, now)).toBe(false);
    expect(attackEnded({ attackEndsAt: null }, now)).toBe(false);
  });
});

describe("groupsFrozen", () => {
  const now = new Date("2027-01-02T20:00:00Z");
  const running = { attackEndsAt: new Date("2027-01-02T21:30:00Z") };
  const over = { attackEndsAt: new Date("2027-01-02T19:15:00Z") };
  it("holds only in a season war whose attack is on", () => {
    expect(groupsFrozen(running, "season", now)).toBe(true);
    expect(groupsFrozen(over, "season", now)).toBe(false);
  });
  it("never holds in an off season", () => {
    expect(groupsFrozen(running, "off_season", now)).toBe(false);
    expect(groupsFrozen(over, "off_season", now)).toBe(false);
  });
});
