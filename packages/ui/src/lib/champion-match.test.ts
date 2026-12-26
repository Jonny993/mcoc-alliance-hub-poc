import { describe, expect, it } from "vitest";

import { compactName, matchesName, searchByName } from "./champion-match";

const names = [
  "Spider-Man (Classic)",
  "Spider-Woman",
  "M.O.D.O.K.",
  "Doctor Strange",
  "Black Panther (Civil War)",
  "Panther",
  "Ghost-Rider",
  "Phoenix",
  "Sasquatch",
  "Léo",
];
const find = (query: string) => searchByName(names, query, (n) => n);

describe("champion name search", () => {
  it("ignores punctuation, spaces, accents and case", () => {
    expect(compactName("M.O.D.O.K.")).toBe("modok");
    expect(find("modok")).toEqual(["M.O.D.O.K."]);
    expect(find("spiderwoman")).toEqual(["Spider-Woman"]);
    expect(find("spider woman")).toEqual(["Spider-Woman"]);
    expect(find("m.o.d")).toEqual(["M.O.D.O.K."]);
    expect(find("leo")).toEqual(["Léo"]);
  });

  it("matches in the middle of words", () => {
    expect(find("squat")).toEqual(["Sasquatch"]);
    expect(find("hostri")).toEqual(["Ghost-Rider"]);
  });

  it("matches several words in any order", () => {
    expect(find("strange doc")).toEqual(["Doctor Strange"]);
  });

  it("puts names that start with the text first, then words, then the rest", () => {
    expect(find("pan")).toEqual(["Panther", "Black Panther (Civil War)"]);
    expect(find("spider")).toEqual(["Spider-Man (Classic)", "Spider-Woman"]);
  });

  it("returns nothing for an empty query or only punctuation", () => {
    expect(find("  ")).toEqual([]);
    expect(find("...")).toEqual([]);
    expect(matchesName("Hulk", "")).toBe(false);
  });

  it("honours the limit", () => {
    expect(searchByName(names, "e", (n) => n, 2)).toHaveLength(2);
  });
});
