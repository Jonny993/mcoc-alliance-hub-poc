import { describe, expect, it, vi } from "vitest";

import { firstBatch, secondBatch } from "./__fixtures__/champion-pages";
import { championQuery, fetchChampionPages } from "./api";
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
    expect(championQuery().get("prop")).toBe("categories|pageimages");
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

  it("asks only for the categories it needs", () => {
    const query = championQuery();
    expect(query.get("gcmtitle")).toBe("Category:Champion");
    expect(query.get("clcategories")).toContain("Category:Unplayable");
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
