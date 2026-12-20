import { describe, expect, it } from "vitest";

import { resolveNameList, splitNameList } from "./name-list";

const catalog = [
  { id: 1, name: "Colossus" },
  { id: 2, name: "Colossus (Age of Apocalypse)" },
  { id: 3, name: "Abomination" },
  { id: 4, name: "Hood" },
  { id: 5, name: "Gwenom" },
  { id: 6, name: "Cyclops (Blue Team)" },
  { id: 7, name: "Cyclops (New Xavier School)" },
];

describe("resolveNameList", () => {
  it("finds champions by full name, ignoring case and accents", () => {
    expect(resolveNameList(["abomination", " HOOD ", "Gwenom"], catalog)).toEqual({
      ids: [3, 4, 5],
      unresolved: [],
    });
  });

  it("prefers the exact name over longer names that contain it", () => {
    expect(resolveNameList(["Colossus"], catalog).ids).toEqual([1]);
  });

  it("accepts a part of a name that fits one champion", () => {
    expect(resolveNameList(["Age of Apocalypse"], catalog).ids).toEqual([2]);
  });

  it("leaves ambiguous and unknown names unresolved, and drops repeats", () => {
    expect(resolveNameList(["Cyclops", "Nobody", "Hood", "hood"], catalog)).toEqual({
      ids: [4],
      unresolved: ["Cyclops", "Nobody"],
    });
  });
});

describe("splitNameList", () => {
  it("splits at commas and semicolons and drops empty parts", () => {
    expect(splitNameList("Abomination, Hood,; Gwenom,")).toEqual(["Abomination", "Hood", "Gwenom"]);
  });
});
