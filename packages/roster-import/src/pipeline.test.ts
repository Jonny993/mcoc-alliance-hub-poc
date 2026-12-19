import { describe, expect, it } from "vitest";
import { readScreenshot } from "./pipeline";
import { PortraitIndex } from "./portrait-index";
import { fakePortrait, solid } from "./test-images";
import type { CardLayout, TextReader } from "./types";

const stubLayout: CardLayout = {
  id: "stub",
  detect: () => [
    {
      layout: "stub",
      stars: 6,
      portrait: { x: 0, y: 0, width: 60, height: 30 },
      rankLine: { x: 0, y: 40, width: 60, height: 10 },
      classIcon: null,
      ascensionCrest: null,
      ascensionDigit: null,
      clipped: false,
    },
  ],
};

describe("readScreenshot", () => {
  it("reads a card with the first layout that finds one", async () => {
    const reader: TextReader = { read: async () => "Rank 5 Sig. 200" };
    const portraits = PortraitIndex.build([{ id: "a", image: fakePortrait(1) }]);
    const progress: number[] = [];
    const cards = await readScreenshot(solid(100, 100, [10, 10, 10]), {
      reader,
      portraits,
      layouts: [{ id: "empty", detect: () => [] }, stubLayout],
      onProgress: (done) => progress.push(done),
    });
    expect(cards).toHaveLength(1);
    expect(cards[0]).toMatchObject({
      layout: "stub",
      stars: 6,
      rank: 5,
      signature: 200,
      ascension: 0,
    });
    expect(cards[0]!.candidates[0]?.id).toBe("a");
    expect(progress).toEqual([1]);
  });

  it("asks the reader again when the first answer is impossible", async () => {
    const answers = ["Rank 5 Sig. 299", "Rank 5 Sig. 200", "Rank 5 Sig. 200"];
    const reader: TextReader = { read: async () => answers.shift() ?? "" };
    const portraits = PortraitIndex.build([{ id: "a", image: fakePortrait(1) }]);
    const [card] = await readScreenshot(solid(100, 100, [10, 10, 10]), {
      reader,
      portraits,
      layouts: [stubLayout],
    });
    expect(card).toMatchObject({ rank: 5, signature: 200 });
  });

  it("returns nothing when no layout recognises the screen", async () => {
    const reader: TextReader = { read: async () => "" };
    const portraits = PortraitIndex.build([]);
    expect(
      await readScreenshot(solid(10, 10, [0, 0, 0]), { reader, portraits, layouts: [] }),
    ).toEqual([]);
  });

  it("reads a My Champions card from its printed name", async () => {
    const reader: TextReader = { read: async () => "HIT- MONKEY" };
    const portraits = PortraitIndex.build([{ id: "x", image: fakePortrait(1) }]);
    const layout: CardLayout = {
      id: "my-champions",
      detect: () => [
        {
          layout: "my-champions",
          stars: 7,
          portrait: { x: 0, y: 0, width: 60, height: 30 },
          rankLine: { x: 0, y: 0, width: 0, height: 0 },
          classIcon: null,
          ascensionCrest: null,
          ascensionDigit: null,
          nameLine: { x: 0, y: 40, width: 60, height: 10 },
          clipped: false,
        },
      ],
    };
    const [card] = await readScreenshot(solid(100, 100, [10, 10, 10]), {
      reader,
      portraits,
      champions: [
        { id: "hit-monkey", name: "Hit-Monkey" },
        { id: "dust", name: "Dust" },
      ],
      layouts: [layout],
    });
    expect(card).toMatchObject({ layout: "my-champions", stars: 7, rank: null, signature: null });
    expect(card!.candidates[0]?.id).toBe("hit-monkey");
  });
});
