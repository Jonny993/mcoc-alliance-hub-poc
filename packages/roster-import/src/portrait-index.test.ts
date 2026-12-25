import { describe, expect, it } from "vitest";
import { PortraitIndex } from "./portrait-index";
import { resample } from "./image";
import { fakePortrait } from "./test-images";

describe("PortraitIndex", () => {
  const refs = Array.from({ length: 25 }, (_, i) => ({
    id: `champ-${i}`,
    championClass: i % 2 === 0 ? ("skill" as const) : ("tech" as const),
    image: fakePortrait(i + 1),
  }));
  const index = PortraitIndex.build(refs);

  // A card shows the lower part of the portrait, slightly differently framed.
  const card = (i: number) => {
    const art = refs[i]!.image;
    return resample(art, { x: 6, y: 30, width: 118, height: 63 }, 168, 90);
  };

  it("finds the right champion first", () => {
    for (const i of [0, 7, 13, 24]) {
      const shot = card(i);
      const [best] = index.match(shot, { x: 0, y: 0, width: 168, height: 90 });
      expect(best?.id).toBe(`champ-${i}`);
    }
  });

  it("recognises a card drawn in grey about as well as one in colour", () => {
    const shot = card(7);
    for (let i = 0; i < shot.data.length; i += 4) {
      const grey = (shot.data[i]! + shot.data[i + 1]! + shot.data[i + 2]!) / 6;
      shot.data.fill(grey, i, i + 3);
    }
    const [best] = index.match(shot, { x: 0, y: 0, width: 168, height: 90 });
    expect(best?.id).toBe("champ-7");
    expect(best!.score).toBeGreaterThan(0.9);
  });

  it("returns the requested number of candidates, best first", () => {
    const shot = card(3);
    const found = index.match(shot, { x: 0, y: 0, width: 168, height: 90 }, { limit: 4 });
    expect(found).toHaveLength(4);
    expect(found[0]!.score).toBeGreaterThanOrEqual(found[1]!.score);
  });

  it("can be narrowed by class", () => {
    const shot = card(3); // a tech champion
    const found = index.match(
      shot,
      { x: 0, y: 0, width: 168, height: 90 },
      { championClass: "skill", limit: 25 },
    );
    expect(found.every((c) => Number(c.id.split("-")[1]) % 2 === 0)).toBe(true);
  });

  it("builds the same index in slices, and stops when asked to", async () => {
    expect((await PortraitIndex.buildAsync(refs)).size).toBe(refs.length);
    const abort = new AbortController();
    abort.abort();
    await expect(PortraitIndex.buildAsync(refs, { signal: abort.signal })).rejects.toThrow();
  });
});
