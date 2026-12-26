import { describe, expect, it } from "vitest";

import { matchChampions, normalizeName } from "./match";

describe("normalizeName", () => {
  it("ignores case, accents, spaces and punctuation", () => {
    expect(normalizeName("SPIDER-MAN  (Pavitr)")).toBe(normalizeName("Spider-Man (Pavitr)"));
    expect(normalizeName("Kate Bishop & Hawkeye")).toBe("katebishopandhawkeye");
    expect(normalizeName("Pé")).toBe("pe");
  });
});

describe("matchChampions", () => {
  const catalog = [
    { id: 1, name: "High Evolutionary" },
    { id: 2, name: "Spider-Man (Pavitr)" },
    { id: 3, name: "Twin" },
    { id: 4, name: "Twin" },
  ];

  it("pairs champions by name and reports the rest", () => {
    const result = matchChampions(
      [
        { id: "highevolutionary", name: "HIGH EVOLUTIONARY" },
        { id: "spiderman_pavitr", name: "SPIDER-MAN (PAVITR)" },
        { id: "unknown", name: "NOBODY" },
      ],
      catalog,
    );
    expect(result.matched).toEqual([
      { championId: 1, sourceId: "highevolutionary" },
      { championId: 2, sourceId: "spiderman_pavitr" },
    ]);
    expect(result.unmatched).toEqual([{ id: "unknown", name: "NOBODY" }]);
  });

  it("does not guess between champions that share a name", () => {
    const result = matchChampions([{ id: "twin", name: "Twin" }], catalog);
    expect(result.matched).toEqual([]);
    expect(result.unmatched).toHaveLength(1);
  });

  it("uses aliases by source id", () => {
    const result = matchChampions([{ id: "pavitr", name: "PAVITR PRABHAKAR" }], catalog, {
      pavitr: "Spider-Man (Pavitr)",
    });
    expect(result.matched).toEqual([{ championId: 2, sourceId: "pavitr" }]);
  });
});
