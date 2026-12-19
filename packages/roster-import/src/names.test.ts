import { describe, expect, it } from "vitest";

import { matchChampionName, normalizeName, type NamedChampion } from "./names";

const champions: NamedChampion[] = [
  { id: "iron-man", name: "Infamous Iron Man", championClass: "tech" },
  { id: "spider-man-miles", name: "Spider-Man (Miles Morales)", championClass: "science" },
  { id: "spider-man-stealth", name: "Spider-Man (Stealth Suit)", championClass: "skill" },
  { id: "baron-zemo", name: "Baron Zemo", championClass: "skill" },
  { id: "hit-monkey", name: "Hit-Monkey", championClass: "skill" },
  { id: "dust", name: "Dust", championClass: "mutant" },
];

describe("normalizeName", () => {
  it("ignores case, accents and punctuation", () => {
    expect(normalizeName("  HIT- MONKEY ")).toBe("hit monkey");
    expect(normalizeName("Jönsson & Co.")).toBe("jonsson and co");
  });
});

describe("matchChampionName", () => {
  it("finds a champion from the printed name", () => {
    expect(matchChampionName("INFAMOUS IRON MAN", champions)[0]?.id).toBe("iron-man");
  });

  it("forgives small OCR mistakes", () => {
    expect(matchChampionName("BARON ZeEMO", champions)[0]?.id).toBe("baron-zemo");
    expect(matchChampionName("HIT- MONKEY", champions)[0]?.id).toBe("hit-monkey");
  });

  it("matches the printed name to a champion whose full name has a suffix", () => {
    const ids = matchChampionName("SPIDER-MAN", champions).map((c) => c.id);
    expect(ids.slice(0, 2).sort()).toEqual(["spider-man-miles", "spider-man-stealth"]);
  });

  it("uses the class to choose between champions that print the same name", () => {
    expect(matchChampionName("SPIDER-MAN", champions, { championClass: "skill" })[0]?.id).toBe(
      "spider-man-stealth",
    );
    expect(matchChampionName("SPIDER-MAN", champions, { championClass: "science" })[0]?.id).toBe(
      "spider-man-miles",
    );
  });

  it("returns nothing for text that looks like no champion", () => {
    expect(matchChampionName("???", champions)).toEqual([]);
    expect(matchChampionName("", champions)).toEqual([]);
  });

  it("limits the number of candidates", () => {
    expect(matchChampionName("SPIDER-MAN", champions, { limit: 1 })).toHaveLength(1);
  });
});
