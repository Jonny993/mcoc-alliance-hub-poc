import { describe, expect, it, vi } from "vitest";

import { firstBatch, secondBatch } from "./__fixtures__/champion-pages";
import {
  championQuery,
  fetchChampionPages,
  fetchSubcategories,
  parseAscendable,
  parseUsageNotes,
} from "./api";
import { selectChampions, slugify, toChampionRecord } from "./champions";

function fakeFetch(...bodies: unknown[]) {
  const queue = [...bodies];
  return vi.fn(
    async (_url: string, _init?: RequestInit) =>
      new Response(JSON.stringify(queue.shift()), { status: 200 }),
  );
}

describe("fetchChampionPages", () => {
  it("follows continuation and merges categories of the same page", async () => {
    const fetchImpl = fakeFetch(firstBatch, secondBatch);
    const pages = await fetchChampionPages(fetchImpl, { delayMs: 0 });

    expect(fetchImpl).toHaveBeenCalledTimes(2);
    const secondUrl = new URL(fetchImpl.mock.calls[1]![0] as string);
    expect(secondUrl.searchParams.get("gcmcontinue")).toBe(firstBatch.continue.gcmcontinue);

    expect(pages).toHaveLength(9);
    expect(pages.find((page) => page.pageid === 5317)?.categories).toEqual([
      "Category:Science",
      "Category:Tier 6",
      "Category:Tier 7",
    ]);
  });

  it("keeps the page's portrait", async () => {
    const pages = await fetchChampionPages(fakeFetch(firstBatch, secondBatch), { delayMs: 0 });
    expect(pages.find((page) => page.title === "Black Bolt")?.imageUrl).toMatch(
      /Black_Bolt_portrait\.png/,
    );
    expect(championQuery().get("prop")).toBe("categories|pageimages|revisions");
    expect(championQuery().get("piprop")).toBe("thumbnail");
    expect(championQuery().get("pithumbsize")).toBe("256");
    expect(championQuery({}, { original: true }).get("piprop")).toBe("original");
    expect(championQuery({}, { original: true }).has("pithumbsize")).toBe(false);
  });

  it("identifies itself to the wiki", async () => {
    const fetchImpl = fakeFetch(secondBatch);
    await fetchChampionPages(fetchImpl, { delayMs: 0 });
    const init = fetchImpl.mock.calls[0]![1] as RequestInit;
    expect((init.headers as Record<string, string>)["User-Agent"]).toContain(
      "mcoc-alliance-hub-poc",
    );
  });

  it("fails on HTTP and API errors", async () => {
    await expect(
      fetchChampionPages(async () => new Response("nope", { status: 503 }), { delayMs: 0 }),
    ).rejects.toThrow("503");
    await expect(
      fetchChampionPages(fakeFetch({ error: { code: "maxlag", info: "lagged" } }), { delayMs: 0 }),
    ).rejects.toThrow("maxlag");
  });

  it("asks for every visible category of the champion pages", () => {
    const query = championQuery();
    expect(query.get("gcmtitle")).toBe("Category:Champion");
    expect(query.get("clshow")).toBe("!hidden");
    expect(query.has("clcategories")).toBe(false);
  });
});

describe("fetchSubcategories", () => {
  it("lists subcategory names across batches", async () => {
    const fetchImpl = fakeFetch(
      {
        continue: { cmcontinue: "next", continue: "-||" },
        query: { categorymembers: [{ title: "Category:Fury" }] },
      },
      { query: { categorymembers: [{ title: "Category:Bleed Immunity" }] } },
    );
    expect(await fetchSubcategories("Category:Ability", fetchImpl, { delayMs: 0 })).toEqual([
      "Fury",
      "Bleed Immunity",
    ]);
    const firstUrl = new URL(fetchImpl.mock.calls[0]![0] as string);
    expect(firstUrl.searchParams.get("cmtype")).toBe("subcat");
  });
});

describe("selectChampions", () => {
  it("keeps playable champions with one class and reports the rest", async () => {
    const pages = await fetchChampionPages(fakeFetch(firstBatch, secondBatch), { delayMs: 0 });
    const { champions, skipped } = selectChampions(pages);

    expect(champions.map((champion) => champion.name)).toEqual([
      "Black Bolt",
      "Black Panther",
      "Captain America (Infinity War)",
      "Quake",
      "Thanos",
    ]);
    expect(skipped).toEqual(
      expect.arrayContaining([
        { title: "Adaptoid", reason: "unplayable" },
        { title: "Boltagon the Accuser", reason: "unplayable" },
        { title: "Champion", reason: "no-class" },
        { title: "Doombot (Cosmic)", reason: "trophy-recruit" },
      ]),
    );
  });

  it("builds the record with rarity and attribution", () => {
    expect(
      toChampionRecord({
        pageid: 5317,
        title: "Captain America (Infinity War)",
        categories: ["Category:Science", "Category:Tier 6", "Category:Tier 7"],
      }),
    ).toEqual({
      slug: "captain-america-infinity-war",
      name: "Captain America (Infinity War)",
      championClass: "science",
      maxRarity: 7,
      source: "mcoc-wiki",
      sourceId: "5317",
      sourceUrl: "https://marvel-contestofchampions.fandom.com/wiki/Captain_America_(Infinity_War)",
      imageUrl: null,
      ascendable: null,
      tags: [],
      abilities: [],
      usageMechanics: null,
      usageAttacker: null,
      usageDefender: null,
    });
  });

  it("splits the wiki categories into tags and abilities", () => {
    const record = toChampionRecord(
      {
        pageid: 10527,
        title: "Adam Warlock",
        categories: [
          "Category:Cosmic",
          "Category:Tier 7",
          "Category:Hero",
          "Category:Offensive: Raw Damage",
          "Category:Marvel Cinematic Universe",
          "Category:Fury",
          "Category:Stun Resistance",
          "Category:Incinerate Immunity",
          "Category:10 Year Challenge",
        ],
      },
      {
        tags: new Set(["Hero", "Offensive: Raw Damage", "Marvel Cinematic Universe"]),
        abilities: new Set(["Fury", "Stun Resistance", "Incinerate Immunity"]),
      },
    );
    expect(record).toMatchObject({
      tags: ["Hero", "Marvel Cinematic Universe", "Offensive: Raw Damage"],
      abilities: ["Fury", "Incinerate Immunity", "Stun Resistance"],
    });
  });

  it("skips pages listed in several classes", () => {
    expect(
      toChampionRecord({ pageid: 1, title: "X", categories: ["Category:Tech", "Category:Mystic"] }),
    ).toEqual({
      skipped: "several-classes",
    });
  });
});

describe("slugify", () => {
  it.each([
    ["Captain America (WWII)", "captain-america-wwii"],
    ["Ms. Marvel (Kamala Khan)", "ms-marvel-kamala-khan"],
    ["Spider-Man 2099", "spider-man-2099"],
    ["Mephisto’s Café", "mephisto-s-cafe"],
  ])("%s → %s", (name, slug) => {
    expect(slugify(name)).toBe(slug);
  });
});

describe("rarity of champions that stop below 6 stars", () => {
  const page = (categories: string[]) => ({
    pageid: 1,
    title: "Quake",
    categories,
  });

  it("reads the highest tier category, not only 6 and 7", () => {
    const record = toChampionRecord(
      page(["Category:Science", "Category:Tier 2", "Category:Tier 5", "Category:Tier 4"]),
    );
    expect("maxRarity" in record && record.maxRarity).toBe(5);
  });

  it("still leaves out trophy recruits that stop below 6 stars", () => {
    expect(
      toChampionRecord(page(["Category:Science", "Category:Trophy Champion", "Category:Tier 5"])),
    ).toEqual({ skipped: "trophy-recruit" });
  });
});

describe("parseAscendable", () => {
  it("reads the infobox flag in any case and with notes", () => {
    expect(parseAscendable("{{Infobox Champion\n|class = X\n|ascendable = Yes\n}}")).toBe(true);
    expect(parseAscendable("|Ascendable = Yes (store)")).toBe(true);
    expect(parseAscendable("|ascendable = No")).toBe(false);
  });

  it("gives null when the page does not say", () => {
    expect(parseAscendable("{{Infobox Champion|class = X}}")).toBeNull();
    expect(parseAscendable("|ascendable = ")).toBeNull();
    expect(parseAscendable(undefined)).toBeNull();
  });
});

describe("parseUsageNotes", () => {
  const page = [
    "==Bio==",
    "Text.",
    "==Mechanics==",
    "Weaving [[Spell|spells]] and '''slinging''' {{Icon}}them.",
    "",
    "==Stats==",
    "{| table",
    "==Champion Summary==",
    "===Attacker Summary===",
    "*Has a chance to [[Nullify]].",
    "**Ramps up.<ref>note</ref>",
    "",
    "===Defender Summary===",
    "*Generates Power.",
    "==Trivia==",
    "*Not included.",
  ].join("\n");

  it("reads the three sections as plain text", () => {
    expect(parseUsageNotes(page)).toEqual({
      mechanics: "Weaving spells and slinging them.",
      attacker: "* Has a chance to Nullify.\n** Ramps up.",
      defender: "* Generates Power.",
    });
  });

  it("gives null for a missing or empty section", () => {
    expect(parseUsageNotes("==Bio==\nText.\n==Mechanics==\n\n==Stats==")).toEqual({
      mechanics: null,
      attacker: null,
      defender: null,
    });
    expect(parseUsageNotes(undefined).mechanics).toBeNull();
  });
});
