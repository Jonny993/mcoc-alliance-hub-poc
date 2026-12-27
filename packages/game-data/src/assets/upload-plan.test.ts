import { describe, expect, it } from "vitest";

import { assetContentType, assetPaths, changedSnapshots, pendingUploads } from "./upload-plan";

describe("assetContentType", () => {
  it("maps the optimized formats to their content types", () => {
    expect(assetContentType("champions/abyss.webp")).toBe("image/webp");
    expect(assetContentType("classes/cosmic.svg")).toBe("image/svg+xml");
    expect(assetContentType("icons/global.webp")).toBe("image/webp");
  });

  it("rejects anything else, such as the manifest", () => {
    expect(assetContentType("champions/manifest.json")).toBeUndefined();
    expect(assetContentType("champions/abyss.png")).toBeUndefined();
  });
});

describe("assetPaths", () => {
  it("keeps only the asset files of the known folders, sorted", () => {
    expect(
      assetPaths([
        "classes/tech.svg",
        ".DS_Store",
        "champions/manifest.json",
        "champions/abyss.webp",
        "other/x.webp",
      ]),
    ).toEqual(["champions/abyss.webp", "classes/tech.svg"]);
  });
});

describe("pendingUploads", () => {
  const local = ["champions/abyss.webp", "champions/ant-man.webp", "classes/tech.svg"];

  it("skips the files already in the store", () => {
    expect(pendingUploads(local, new Set(["champions/abyss.webp"]))).toEqual([
      "champions/ant-man.webp",
      "classes/tech.svg",
    ]);
  });

  it("sends everything again with force", () => {
    expect(pendingUploads(local, new Set(local), true)).toEqual(local.slice().sort());
  });

  it("sends nothing when the store is complete", () => {
    expect(pendingUploads(local, new Set(local))).toEqual([]);
  });
});

describe("pendingUploads with --only", () => {
  const local = ["champions/captain-marvel.webp", "champions/abyss.webp", "classes/tech.svg"];

  it("sends just the listed files, replacing them when forced", () => {
    expect(
      pendingUploads(local, new Set(["champions/captain-marvel.webp"]), true, [
        "champions/captain-marvel.webp",
      ]),
    ).toEqual(["champions/captain-marvel.webp"]);
  });

  it("leaves the other files alone without force", () => {
    expect(
      pendingUploads(local, new Set(["champions/captain-marvel.webp"]), false, [
        "champions/captain-marvel.webp",
      ]),
    ).toEqual([]);
  });
});

describe("saved source copies", () => {
  it("are accepted as assets and sent again only when changed", () => {
    const local = ["snapshots/mcoc-gg-champions.json", "snapshots/mcoc-gg-page-css__global.css"];
    expect(assetContentType(local[0] as string)).toBe("application/json");
    expect(assetContentType(local[1] as string)).toBe("text/css");
    expect(pendingUploads(local, new Set(local))).toEqual([]);
    expect(pendingUploads(local, new Set(local), false, [], new Set([local[1] as string]))).toEqual(
      [local[1]],
    );
  });

  it("are new when the store lacks them", () => {
    expect(pendingUploads(["snapshots/a.json"], new Set())).toEqual(["snapshots/a.json"]);
  });
});

describe("changedSnapshots", () => {
  const file = (path: string, size: number, hash: string) => ({ path, size, hash });

  it("compares with the recorded hash of what the store has", () => {
    const changed = changedSnapshots(
      [file("snapshots/a.json", 5, "h1"), file("snapshots/b.json", 5, "h2")],
      { "snapshots/a.json": "h1", "snapshots/b.json": "other" },
      new Map([
        ["snapshots/a.json", 5],
        ["snapshots/b.json", 5],
      ]),
    );
    expect([...changed]).toEqual(["snapshots/b.json"]);
  });

  it("falls back to the size in the listing when nothing was recorded", () => {
    const changed = changedSnapshots(
      [file("snapshots/a.json", 5, "h1"), file("snapshots/b.json", 6, "h2")],
      {},
      new Map([
        ["snapshots/a.json", 5],
        ["snapshots/b.json", 7],
      ]),
    );
    expect([...changed]).toEqual(["snapshots/b.json"]);
  });
});
