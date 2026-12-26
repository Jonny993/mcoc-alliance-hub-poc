import { describe, expect, it } from "vitest";

import { statRows } from "./stats";

const zero = {
  attack: 0,
  health: 0,
  critRate: 0,
  critDamage: 0,
  armor: 0,
  block: 0,
  critResist: 0,
  physicalResist: 0,
  energyResist: 0,
  tower: null,
};

describe("statRows", () => {
  const all = [
    { championId: 1, ...zero, attack: 100, health: 900, tower: 35 },
    { championId: 2, ...zero, attack: 300, health: 800, armor: 5 },
    { championId: 3, ...zero, attack: 200 },
  ];

  it("ranks each stat among the champions that have it", () => {
    const rows = statRows(all, 1);
    expect(
      rows.map(({ label, value, rank, total, max }) => ({ label, value, rank, total, max })),
    ).toEqual([
      { label: "Attack", value: 100, rank: 3, total: 3, max: 300 },
      { label: "Health", value: 900, rank: 1, total: 2, max: 900 },
      { label: "Towers rating", value: 35, rank: undefined, total: undefined, max: 40 },
    ]);
  });

  it("fills the bar by rank among the different values plus ten, and picks a tier", () => {
    const [attack, health, tower] = statRows(all, 1);
    // Attack: 3 different values + 10 = 13; rank 3 -> (13 + 1 - 3) / 13.
    expect(attack?.fill).toBeCloseTo(11 / 13);
    expect(attack?.tone).toBe("good");
    expect(health?.tone).toBe("top");
    expect(tower).toMatchObject({ badge: "+35", tone: "good", fill: 35 / 40 });
  });

  it("leaves out stats the champion does not have", () => {
    expect(statRows(all, 3).map((row) => row.label)).toEqual(["Attack"]);
  });

  it("is empty for an unknown champion", () => {
    expect(statRows(all, 99)).toEqual([]);
    expect(statRows(all, undefined)).toEqual([]);
  });
});
