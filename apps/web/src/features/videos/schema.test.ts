import { describe, expect, it } from "vitest";

import { editVideoSchema } from "./schema";

describe("editVideoSchema", () => {
  it("drops the versions, so saving an edit never clears them", () => {
    const parsed = editVideoSchema.parse({
      videoId: "1",
      defenderId: "2",
      counterId: "3",
      node: "41",
      defenderStars: "7",
      defenderRank: "4",
      counterAscension: "1",
    });
    for (const key of [
      "defenderStars",
      "defenderRank",
      "defenderAscension",
      "counterStars",
      "counterRank",
      "counterAscension",
    ]) {
      expect(parsed).not.toHaveProperty(key);
    }
  });
});
