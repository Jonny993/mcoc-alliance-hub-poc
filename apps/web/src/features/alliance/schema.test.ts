import { describe, expect, it } from "vitest";

import { allianceInputSchema, checkLimits, countByBattlegroup, memberInputSchema } from "./schema";

const member = (id: number, battlegroup: number) => ({ id, battlegroup });
const full = (battlegroup: number, from = 1) =>
  Array.from({ length: 10 }, (_, index) => member(from + index, battlegroup));

describe("allianceInputSchema", () => {
  it("trims the name and rejects an empty one", () => {
    const parse = (name: string) => allianceInputSchema.safeParse({ name, tag: "DRG" });
    expect(allianceInputSchema.parse({ name: "  Dragons  ", tag: "DRG" }).name).toBe("Dragons");
    expect(parse("   ").success).toBe(false);
    expect(parse("x".repeat(41)).success).toBe(false);
  });

  it("needs a tag that can be part of an address", () => {
    const parse = (tag: string) => allianceInputSchema.safeParse({ name: "Dragons", tag });
    expect(parse("XMN·D").success).toBe(true);
    expect(parse("").success).toBe(false);
    expect(parse("★·★").success).toBe(false);
    expect(parse("Login").success).toBe(false);
  });
});

describe("memberInputSchema", () => {
  const valid = { inGameName: " Thor ", telegramName: "@thor", battlegroup: "2", role: "officer" };

  it("parses form values", () => {
    expect(memberInputSchema.parse(valid)).toEqual({
      inGameName: "Thor",
      telegramName: "thor",
      battlegroup: 2,
      role: "officer",
    });
  });

  it("treats an empty Telegram name as not set", () => {
    expect(memberInputSchema.parse({ ...valid, telegramName: "" }).telegramName).toBeUndefined();
    expect(
      memberInputSchema.parse({ ...valid, telegramName: undefined }).telegramName,
    ).toBeUndefined();
  });

  it("requires the in-game name", () => {
    const result = memberInputSchema.safeParse({ ...valid, inGameName: " " });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe("In-game name is required");
  });

  it("accepts only battlegroups 1, 2 and 3", () => {
    for (const battlegroup of ["0", "4", "1.5", "x"]) {
      expect(memberInputSchema.safeParse({ ...valid, battlegroup }).success).toBe(false);
    }
  });

  it("accepts only known roles", () => {
    expect(memberInputSchema.safeParse({ ...valid, role: "owner" }).success).toBe(false);
  });
});

describe("limits", () => {
  it("counts members per battlegroup", () => {
    expect(countByBattlegroup([member(1, 1), member(2, 1), member(3, 3)])).toEqual({
      1: 2,
      2: 0,
      3: 1,
    });
  });

  it("allows a member while the battlegroup has room", () => {
    expect(checkLimits([...full(1).slice(0, 9)], 1)).toEqual({ ok: true });
  });

  it("refuses an eleventh member in a battlegroup", () => {
    const result = checkLimits(full(1), 1);
    expect(result.ok).toBe(false);
    expect(result.message).toContain("Battlegroup 1 is full");
    expect(checkLimits(full(1), 2)).toEqual({ ok: true });
  });

  it("refuses a thirty-first member", () => {
    const members = [...full(1), ...full(2, 11), ...full(3, 21)];
    const result = checkLimits(members, 1);
    expect(result.ok).toBe(false);
    expect(result.message).toContain("alliance is full");
  });

  it("does not count the member that is being moved", () => {
    expect(checkLimits(full(1), 1, 1)).toEqual({ ok: true });
  });
});
