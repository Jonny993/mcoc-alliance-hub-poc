import { describe, expect, it } from "vitest";

import {
  classifyCopy,
  freePlaces,
  overflow,
  suggestBattlegroup,
  type CopySource,
  type CopyTarget,
} from "./copy-plan";

const source = (over: Partial<CopySource> = {}): CopySource => ({
  id: 1,
  inGameName: "Alpha",
  userId: "u1",
  battlegroup: 1,
  ...over,
});
const target = (over: Partial<CopyTarget> = {}): CopyTarget => ({
  id: 10,
  inGameName: "Other",
  userId: null,
  battlegroup: 1,
  disabled: false,
  ...over,
});

describe("classifyCopy", () => {
  it("copies a player nobody there matches", () => {
    expect(classifyCopy(source(), [target()])).toEqual({ kind: "new" });
  });

  it("brings back a removed player with the same account, whatever their name", () => {
    const removed = target({ id: 7, userId: "u1", inGameName: "Old name", disabled: true });
    expect(classifyCopy(source(), [removed])).toEqual({ kind: "reactivate", targetId: 7 });
  });

  it("leaves out an account that is already active there", () => {
    expect(classifyCopy(source(), [target({ userId: "u1" })])).toEqual({
      kind: "skip",
      reason: "Already in this alliance",
    });
  });

  it("leaves out a name taken by somebody else, removed or not, ignoring case", () => {
    expect(classifyCopy(source(), [target({ inGameName: "ALPHA", disabled: true })])).toEqual({
      kind: "skip",
      reason: "Name already taken there",
    });
  });

  it("does not match accounts when the player has none", () => {
    expect(classifyCopy(source({ userId: null }), [target({ userId: null })])).toEqual({
      kind: "new",
    });
  });
});

describe("room", () => {
  const filled = (bg: number, n: number) =>
    Array.from({ length: n }, (_, i) =>
      target({ id: 100 * bg + i, inGameName: `p${bg}${i}`, battlegroup: bg }),
    );

  it("counts only active players", () => {
    const targets = [...filled(1, 9), target({ id: 999, inGameName: "gone", disabled: true })];
    expect(freePlaces(targets).perGroup[1]).toBe(1);
    expect(freePlaces(targets).total).toBe(21);
  });

  it("finds the battlegroup that overflows", () => {
    const targets = filled(2, 9);
    expect(overflow([{ battlegroup: 2 }, { battlegroup: 2 }], targets)).toEqual({ battlegroup: 2 });
    expect(overflow([{ battlegroup: 2 }, { battlegroup: 3 }], targets)).toBeNull();
  });

  it("finds an alliance that cannot take everybody", () => {
    const targets = [...filled(1, 10), ...filled(2, 10), ...filled(3, 9)];
    expect(overflow([{ battlegroup: 3 }, { battlegroup: 3 }], targets)).toBe("alliance");
  });

  it("suggests the own battlegroup, else the first with room", () => {
    const targets = filled(1, 10);
    expect(suggestBattlegroup(source({ battlegroup: 1 }), targets, [])).toBe(2);
    expect(suggestBattlegroup(source({ battlegroup: 3 }), targets, [])).toBe(3);
  });
});
