import { describe, expect, it } from "vitest";

import { pickBattlegroup } from "./default-battlegroup";

const members = [
  { id: 1, battlegroup: 2 },
  { id: 2, battlegroup: 3 },
];

describe("pickBattlegroup", () => {
  it("keeps the battlegroup of the address", () => {
    expect(pickBattlegroup(1, members, 2)).toBe(1);
  });

  it("opens the player's own battlegroup", () => {
    expect(pickBattlegroup(undefined, members, 2)).toBe(3);
    expect(pickBattlegroup(7, members, 1)).toBe(2);
  });

  it("falls back to BG1 without a linked player", () => {
    expect(pickBattlegroup(undefined, members, null)).toBe(1);
    expect(pickBattlegroup(undefined, members, 9)).toBe(1);
  });
});
