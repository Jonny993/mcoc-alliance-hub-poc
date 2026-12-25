import { describe, expect, it } from "vitest";

import { deletionLines } from "./delete-roster-lines";

describe("deletionLines", () => {
  it("lists only what goes with the roster", () => {
    expect(deletionLines({ champions: 48, defenders: 0, plannedFights: 0 })).toEqual([
      "48 champions in the roster",
    ]);
  });

  it("adds the defenders and planned fights with their plural", () => {
    const lines = deletionLines({ champions: 1, defenders: 1, plannedFights: 3 });
    expect(lines[0]).toBe("1 champion in the roster");
    expect(lines[1]).toContain("1 defender placed");
    expect(lines[2]).toContain("3 planned fights");
  });
});
