import { describe, expect, it } from "vitest";

import { searchChampions } from "./search";
import type { ChampionOption } from "./types";

const champion = (id: number, name: string): ChampionOption => ({
  id,
  name,
  championClass: "skill",
  portraitUrl: "/assets/x.webp",
  imageUrl: null,
  maxRarity: 7,
});

const list = [
  champion(1, "Spider-Man (Classic)"),
  champion(2, "Doctor Strange"),
  champion(3, "Black Panther (Civil War)"),
  champion(4, "Panther"),
  champion(5, "Hulk"),
  champion(6, "Thor"),
];

describe("searchChampions", () => {
  it("returns nothing for an empty query", () => {
    expect(searchChampions(list, "  ")).toEqual([]);
  });

  it("matches every word, ignoring case and accents", () => {
    expect(searchChampions(list, "STRANGE doc").map((c) => c.id)).toEqual([2]);
    expect(searchChampions(list, "spidér").map((c) => c.id)).toEqual([1]);
    expect(searchChampions(list, "spider-man").map((c) => c.id)).toEqual([1]);
  });

  it("puts names that start with the first word first", () => {
    expect(searchChampions(list, "panther").map((c) => c.id)).toEqual([4, 3]);
  });

  it("limits the number of results", () => {
    expect(searchChampions(list, "o", 2)).toHaveLength(2);
  });
});
