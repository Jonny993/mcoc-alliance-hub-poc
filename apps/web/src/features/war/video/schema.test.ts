import { describe, expect, it } from "vitest";

import { saveWarDefendersSchema } from "../schema";

const base = { warId: "3", battlegroup: "2" };

describe("saveWarDefendersSchema", () => {
  it("reads the defenders field", () => {
    const result = saveWarDefendersSchema.safeParse({
      ...base,
      defenders: JSON.stringify([
        { node: 15, championId: 7 },
        { node: 20, championId: 9 },
      ]),
    });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.defenders).toHaveLength(2);
  });

  it.each([
    ["not json", "oops"],
    ["empty", "[]"],
    ["a node out of range", JSON.stringify([{ node: 51, championId: 1 }])],
    [
      "a node twice",
      JSON.stringify([
        { node: 4, championId: 1 },
        { node: 4, championId: 2 },
      ]),
    ],
    ["a missing champion", JSON.stringify([{ node: 4 }])],
  ])("rejects %s", (_name, defenders) => {
    expect(saveWarDefendersSchema.safeParse({ ...base, defenders }).success).toBe(false);
  });
});
