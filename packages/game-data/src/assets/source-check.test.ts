import { describe, expect, it } from "vitest";

import { staleChampions, unrecordedChampions } from "./source-check";

const wiki = (name: string, slug: string, imageUrl: string | null) => ({ name, slug, imageUrl });

describe("staleChampions", () => {
  it("flags a portrait whose wiki source changed", () => {
    const champions = [wiki("Captain Marvel", "captain-marvel", "https://wiki/new.png")];
    const recorded = [{ name: "Captain Marvel", source: "https://mcoc.gg/old.webp" }];
    expect(staleChampions(champions, recorded)).toEqual(["captain-marvel"]);
  });

  it("keeps a portrait whose source is unchanged", () => {
    const champions = [wiki("Scarlet Witch", "scarlet-witch", "https://wiki/sw.png")];
    const recorded = [{ name: "Scarlet Witch", source: "https://wiki/sw.png" }];
    expect(staleChampions(champions, recorded)).toEqual([]);
  });

  it("does not guess for champions with no recorded source", () => {
    const champions = [wiki("Thanos", "thanos", "https://wiki/t.png")];
    expect(staleChampions(champions, [])).toEqual([]);
    expect(unrecordedChampions(champions, [])).toEqual(["Thanos"]);
  });

  it("does not flag when the wiki has no image", () => {
    const champions = [wiki("Hulk", "hulk", null)];
    const recorded = [{ name: "Hulk", source: "https://mcoc.gg/hulk.webp" }];
    expect(staleChampions(champions, recorded)).toEqual([]);
  });
});
