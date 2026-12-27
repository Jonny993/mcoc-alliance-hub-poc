import { describe, expect, it } from "vitest";

import {
  classOf,
  isoDay,
  isShownTag,
  parseGgData,
  parseHowToPlay,
  plain,
  relicPrestige,
  type GgFiles,
} from "./parse";

const files: GgFiles = {
  champions: {
    data: [
      {
        id: 1,
        name: "Northstar",
        class: 3,
        attack: 10657,
        health: 136082,
        critrate: 822,
        critdamage: 1686,
        armor: 688,
        block: 4889,
        critresist: 0,
        physicalresist: 240,
        energyresist: 0,
        relic: 3,
        alt_relics: [3, 4],
        runes: [0, 7, 9],
        tags: ["S3", "A9", "AW10", "R11"],
        image: "northstar",
        hits: [["CP", "CP"], ["CE"], [], [], [], [], ["PP"], ["CP"], []],
        tower: 35,
        focus_attack: 5,
        focus_defense: 2,
        synergy: [[2]],
        synergy_map: [738],
        ability: [5, 6],
        immune: ["I1", "I1C"],
      },
      {
        id: 2,
        name: "Plain One",
        class: 1,
        relic: 4,
        runes: [],
        tags: [],
        ability: [],
        immune: [],
      },
    ],
  },
  relics: {
    data: [
      {
        id: 3,
        type: "Battlecast",
        name: "Gambit Battlecast",
        class: 3,
        striker: "<h>Gambit</h>Final hit <em>Rogue:</em> pauses.",
        innate: 7,
        abilities: [8, 9],
        attributes: [7, 9],
        rarity: [4, 5],
      },
      {
        id: 4,
        type: "Statcast",
        name: "Tough Relic",
        class: 8,
        striker: "",
        innate: "",
        abilities: [],
        attributes: [],
        rarity: [1],
      },
    ],
  },
  relics_abilities: {
    data: [
      { id: 7, name: "Innate", desc: "Does <g>things</g>." },
      { id: 8, name: "First Pick", desc: "One" },
      { id: 9, name: "Second Pick", desc: "Two" },
    ],
  },
  relics_attributes: {
    data: [
      { id: 7, name: "Physical Resist Up", desc: "+1" },
      { id: 9, name: "Crit Resist Up", desc: "+2" },
    ],
  },
  abilities: {
    data: [
      { id: "5", name: "Momentum", class: "momentum", glossary: "Builds <h>up</h>." },
      { id: "6", name: "Prowess", class: "prowess" },
    ],
  },
  immunities: {
    data: [
      { id: "I1", name: "Bleed", class: "bleed" },
      { id: "I1C", name: "Bleed", class: "bleed" },
    ],
  },
  focus: {
    data: [
      { id: 2, name: "Block Penetration" },
      { id: 5, name: "Special Damage", class: "special" },
    ],
  },
  synergies: {
    data: [
      { id: "738", name: "True North", desc: "<g>Northstar: Does a.</g><g>Plain One: Does b.</g>" },
    ],
  },
  tags: {
    data: [
      { id: "S3", tag: "Offensive: Burst" },
      { id: "A9", tag: "Hero" },
      { id: "AW10", tag: "War tag" },
      { id: "R11", tag: "2024" },
    ],
  },
};

describe("plain", () => {
  it("drops markup and keeps the words apart", () => {
    expect(plain("<h>Storm</h>Gain <g>Rampage</g>")).toBe("Storm: Gain Rampage");
  });
});

describe("classOf", () => {
  it("maps 1-6 to the classes in game order and anything else to null", () => {
    expect(classOf(1)).toBe("cosmic");
    expect(classOf(6)).toBe("mystic");
    expect(classOf(8)).toBeNull();
  });
});

describe("isShownTag", () => {
  it("keeps playstyle, alignment and origin tags only", () => {
    expect(["S3", "A9", "O25"].every(isShownTag)).toBe(true);
    expect(["AW10", "R11", "AQ0", "SC1"].some(isShownTag)).toBe(false);
  });
});

describe("isoDay", () => {
  it("turns month/day/year into an ISO day and refuses anything else", () => {
    expect(isoDay("8/13/2025")).toBe("2025-08-13");
    expect(isoDay("2/30/2025")).toBeNull();
    expect(isoDay("soon")).toBeNull();
    expect(isoDay(undefined)).toBeNull();
  });
});

describe("relicPrestige", () => {
  it("reads rarity and rank from the column names, lowest first, 0 as not known", () => {
    expect(relicPrestige({ pi: 4084, pi_72: 4084, pi_65: 3060, pi_71: 0, name: "x" })).toEqual([
      { stars: 6, rank: 5, value: 3060 },
      { stars: 7, rank: 1, value: null },
      { stars: 7, rank: 2, value: 4084 },
    ]);
  });
});

describe("parseGgData", () => {
  const data = parseGgData(files);

  it("reads the stats", () => {
    expect(data.stats[0]).toMatchObject({ slug: "northstar", attack: 10657, physicalResist: 240 });
  });

  it("reads the tower rating and the icons of abilities, immunities and focus", () => {
    expect(data.stats[0]).toMatchObject({ tower: 35 });
    expect(data.stats[1]).toMatchObject({ tower: null });
    expect(data.effects).toContainEqual({
      kind: "ability",
      name: "Momentum",
      icon: "momentum",
      description: "Builds up.",
    });
    expect(data.effects.filter((e) => e.name === "Bleed Immunity")).toHaveLength(1);
    expect(data.effects).toContainEqual({
      kind: "focus",
      name: "Special Damage",
      icon: "special",
      description: null,
    });
  });

  it("reads the stat focus by name", () => {
    expect(data.stats[0]).toMatchObject({
      focusAttack: "Special Damage",
      focusDefense: "Block Penetration",
    });
    expect(data.stats[1]).toMatchObject({ focusAttack: null });
  });

  it("lists a synergy on the champion that has it and on its partners", () => {
    expect(data.synergies).toEqual([
      {
        slug: "northstar",
        sourceId: 738,
        position: 0,
        name: "True North",
        description: "Northstar: Does a.\nPlain One: Does b.",
        partners: ["Plain One"],
      },
      {
        slug: "plain-one",
        sourceId: 738,
        position: 0,
        name: "True North",
        description: "Northstar: Does a.\nPlain One: Does b.",
        partners: ["Northstar"],
      },
    ]);
  });

  it("reads relics with their effects and classes", () => {
    expect(data.relics[0]).toMatchObject({
      image: null,
      relicType: "Battlecast",
      championClass: "mutant",
      striker: "Gambit: Final hit Rogue: pauses.",
      innate: { name: "Innate", description: "Does things." },
    });
    expect(data.relics[1]).toMatchObject({ championClass: null, innate: null, striker: null });
  });

  it("lists the primary relic first, without repeats, and the Battlecast picks", () => {
    expect(data.championRelics[0]).toEqual({
      slug: "northstar",
      relicSourceIds: [3, 4],
      picks: [["First Pick", "Physical Resist Up", "Crit Resist Up"], []],
    });
    expect(data.championRelics[1]).toMatchObject({ relicSourceIds: [4], picks: [[]] });
  });

  it("builds a kit from shown tags, abilities and immunities", () => {
    expect(data.kits[0]).toEqual({
      slug: "northstar",
      tags: ["Offensive: Burst", "Hero"],
      abilities: ["Momentum", "Prowess", "Bleed Immunity"],
    });
  });
});

describe("parseHowToPlay", () => {
  const html = `<html><body><div id="x">
    <h>General Rotation</h>
    <ol>
      <li>Strike to build 2 bars.</li>
      <li><cmd class="sp-2">Special 2</cmd> to activate <cmd class="m">M</cmd><cmd class="l x">L</cmd>.</li>
      <li>
        <p>Perform one of the following:</p>
        <p class="bullet"><cmd class="h">H</cmd> then <cmd class="sp-1">Special 1</cmd></p>
        <p class="bullet">Wait.</p>
      </li>
    </ol>
    <h>Second</h>
    <ol><li>Repeat.</li></ol>
  </div></body></html>`;

  it("reads headings, steps, moves and bullet lines", () => {
    expect(parseHowToPlay(html)).toEqual([
      {
        heading: "General Rotation",
        steps: [
          { text: "Strike to build 2 bars.", bullets: [] },
          { text: "{Special 2} to activate {M}{L}.", bullets: [] },
          { text: "Perform one of the following:", bullets: ["{H} then {Special 1}", "Wait."] },
        ],
      },
      { heading: "Second", steps: [{ text: "Repeat.", bullets: [] }] },
    ]);
  });

  it("returns null when there are no steps", () => {
    expect(parseHowToPlay("<html><body></body></html>")).toBeNull();
  });

  it("is attached to the champion by its image name, with the basic hits", () => {
    const data = parseGgData(files, { northstar: html });
    expect(data.stats[0]?.howToPlay?.[0]?.heading).toBe("General Rotation");
    expect(data.stats[0]?.hits).toEqual([["CP", "CP"], ["CE"], [], [], [], [], ["PP"]]);
    expect(data.stats[1]).toMatchObject({ howToPlay: null, hits: null });
  });
});

describe("kit", () => {
  const kitFiles = {
    northstar: {
      abilities: [
        { title: "Always Active", content: ["Gain <h>20%</h> Crit Resistance.", "Second line."] },
        { title: "Signature Ability - Mach", content: ["Faster."] },
      ],
    },
  };
  const withKit: GgFiles = {
    ...files,
    champions: {
      data: [
        {
          ...(files.champions as { data: Record<string, unknown>[] }).data[0],
          ability_type: [
            [2, 1],
            [1, 2],
          ],
          ability_map: [[{ t: 1, c: [1] }], [{ t: 2, c: [1] }]],
          immune: ["I1"],
          immune_map: [[{ t: 1, c: [1, 2] }]],
          xchampion: [2],
          counters: [2, 999],
        },
        (files.champions as { data: Record<string, unknown>[] }).data[1],
      ],
    },
  };
  const kit = parseGgData(withKit, {}, kitFiles).stats[0]?.kit;

  it("keeps the kit text as titled blocks", () => {
    expect(kit?.blocks[0]).toEqual({
      title: "Always Active",
      content: ["Gain 20% Crit Resistance.", "Second line."],
    });
  });

  it("builds ability tiles with their type, glossary and the lines they point to", () => {
    expect(kit?.abilities[0]).toEqual({
      name: "Momentum",
      icon: "momentum",
      type: 2,
      glossary: "Builds up.",
      sources: [{ title: "Always Active", lines: ["Gain 20% Crit Resistance."] }],
      synergy: null,
    });
    expect(kit?.abilities[1]?.sources[0]?.title).toBe("Signature Ability - Mach");
  });

  it("builds immunity tiles and lists the champions it matches or counters", () => {
    expect(kit?.immunities[0]).toMatchObject({
      name: "Bleed",
      icon: "bleed",
      sources: [{ lines: ["Gain 20% Crit Resistance.", "Second line."] }],
    });
    expect(kit?.strongMatchups).toEqual([{ name: "Plain One", slug: "plain-one" }]);
    expect(kit?.strongCounters).toEqual([{ name: "Plain One", slug: "plain-one" }]);
  });
});
