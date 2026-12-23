import { describe, expect, it } from "vitest";
import { KnownLines } from "./known-lines";
import { defaultLayouts, readScreenshot } from "./pipeline";
import { PortraitIndex } from "./portrait-index";
import { fakePortrait, fillRect, solid } from "./test-images";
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

  it("reads the same line once, and other text again", async () => {
    let reads = 0;
    const reader: TextReader = {
      read: async () => {
        reads++;
        return "Rank 5 Sig. 200";
      },
    };
    const image = solid(400, 100, [20, 20, 20]);
    const line = (y: number, bars: number[]) => {
      for (const x of bars) fillRect(image, x, y + 6, 4, 14, [230, 230, 230]);
      return { ...stubLayout.detect(image)[0]!, rankLine: { x: 0, y, width: 180, height: 25 } };
    };
    const cards = [line(0, [20, 40, 120]), line(30, [21, 41, 121]), line(60, [20, 40, 128])];
    const read = (layout: CardLayout["detect"], knownLines: KnownLines) =>
      readScreenshot(image, {
        reader,
        portraits: PortraitIndex.build([]),
        layouts: [{ id: "stub", detect: layout }],
        knownLines,
      });
    const knownLines = new KnownLines();
    const [, second] = await read(() => cards.slice(0, 2), knownLines);
    expect(second).toMatchObject({ rank: 5, signature: 200 });
    expect(reads).toBe(2);
    // The next screenshot of the same import still knows it; a line with a digit elsewhere is read.
    await read(() => cards.slice(0, 1), knownLines);
    expect(reads).toBe(2);
    await read(() => cards.slice(2), knownLines);
    expect(reads).toBe(4);
  });

  it("gives up on a faded line after two reads and takes no number from its noise", async () => {
    const answers = ["", "3", "Rank 5 Sig. 200", "Rank 5 Sig. 200"];
    const reader: TextReader = { read: async () => answers.shift() ?? "" };
    const [card] = await readScreenshot(solid(100, 100, [10, 10, 10]), {
      reader,
      portraits: PortraitIndex.build([]),
      layouts: [stubLayout],
    });
    expect(card).toMatchObject({ rank: null, signature: null, ascension: null });
    expect(answers).toHaveLength(2);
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

describe("defaultLayouts", () => {
  const SILVER: [number, number, number] = [200, 220, 235];
  /** The first layout that finds cards, as `readScreenshot` picks it. */
  const pick = (image: ReturnType<typeof solid>) => {
    for (const layout of defaultLayouts) {
      const cards = layout.detect(image);
      if (cards.length > 0) return { id: layout.id, cards };
    }
    return undefined;
  };
  /** Rows of cards with stars `pitch` pixels apart, on a screen as tall as the reference. */
  const screen = (columns: number, cardPitch: number, pitch: number, size: number) => {
    const image = solid(2556, 1179, [40, 40, 40]);
    for (const y of [380, 640]) {
      for (let col = 0; col < columns; col++) {
        for (let star = 0; star < 7; star++) {
          fillRect(image, 300 + col * cardPitch + Math.round(star * pitch), y, size, size, SILVER);
        }
      }
    }
    return image;
  };

  it("reads small stars as the Battle Deck, before My Champions gets a say", () => {
    expect(defaultLayouts[0]!.id).toBe("battle-deck");
    expect(pick(screen(8, 204, 25, 22))).toMatchObject({ id: "battle-deck" });
    expect(pick(screen(8, 204, 25, 22))!.cards).toHaveLength(16);
  });

  it("leaves the bigger stars of My Champions to its own layout", () => {
    expect(pick(screen(6, 344, 37.2, 22))).toMatchObject({ id: "my-champions" });
  });

  it("still reads a Battle Deck of unusual proportions when nothing else fits", () => {
    expect(pick(screen(8, 204, 18, 14))).toMatchObject({ id: "battle-deck-any-size" });
  });
});
