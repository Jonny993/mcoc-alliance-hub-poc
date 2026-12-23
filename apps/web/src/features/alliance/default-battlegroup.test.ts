import { describe, expect, it } from "vitest";

import { pickBattlegroup, rememberedValue } from "./default-battlegroup";

const members = [
  { id: 1, battlegroup: 2 },
  { id: 2, battlegroup: 3 },
];

const pick = (memberId: number | null, remembered?: string, requested?: number) =>
  pickBattlegroup({ requested, remembered, members, memberId });

describe("pickBattlegroup", () => {
  it("keeps the battlegroup of the address", () => {
    expect(pick(2, rememberedValue(2, 2), 1)).toBe(1);
  });

  it("opens the player's own battlegroup until another one is picked", () => {
    expect(pick(2)).toBe(3);
    expect(pick(1, undefined, 7)).toBe(2);
  });

  it("returns to the battlegroup last picked", () => {
    expect(pick(2, rememberedValue(2, 1))).toBe(1);
    expect(pick(null, rememberedValue(null, 2))).toBe(2);
  });

  it("ignores what was picked as another player", () => {
    expect(pick(2, rememberedValue(1, 1))).toBe(3);
  });

  it("falls back to BG1 without a linked player", () => {
    expect(pick(null)).toBe(1);
    expect(pick(9, "nonsense")).toBe(1);
  });
});
