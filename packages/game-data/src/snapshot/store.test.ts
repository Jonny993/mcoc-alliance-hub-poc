import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createSnapshotStore } from "./store";

const json = (text: string): boolean => {
  try {
    return Array.isArray((JSON.parse(text) as { data?: unknown }).data);
  } catch {
    return false;
  }
};

describe("snapshot store", () => {
  let root: string;
  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), "snapshots-"));
    vi.spyOn(console, "warn").mockImplementation(() => {});
  });
  afterEach(async () => {
    vi.restoreAllMocks();
    await rm(root, { recursive: true, force: true });
  });

  it("saves a good answer and returns it", async () => {
    const store = createSnapshotStore(root);
    const result = await store.fetch("a.json", async () => '{"data":[1]}', json);
    expect(result).toEqual({ text: '{"data":[1]}', saved: true });
    expect(await readFile(join(root, "a.json"), "utf8")).toBe('{"data":[1]}');
  });

  it("falls back to the saved copy when the source fails", async () => {
    const store = createSnapshotStore(root);
    await store.fetch("a.json", async () => '{"data":[1]}', json);
    const result = await store.fetch(
      "a.json",
      async () => {
        throw new Error("down");
      },
      json,
    );
    expect(result).toEqual({ text: '{"data":[1]}', saved: false });
  });

  it("never replaces a good copy with an empty or broken answer", async () => {
    const store = createSnapshotStore(root);
    await store.fetch("a.json", async () => '{"data":[1]}', json);
    for (const bad of ['{"data":[]}', "<html>error</html>", ""]) {
      const result = await store.fetch(
        "a.json",
        async () => bad,
        (text) => json(text) && JSON.parse(text).data.length > 0,
      );
      expect(result.text).toBe('{"data":[1]}');
    }
    expect(await store.read("a.json")).toBe('{"data":[1]}');
  });

  it("throws when the source fails and nothing was saved", async () => {
    const store = createSnapshotStore(root);
    await expect(store.fetch("b.json", async () => "nope", json)).rejects.toThrow(
      /no good saved copy/,
    );
  });

  it("refuses names that leave the folder", async () => {
    const store = createSnapshotStore(root);
    await expect(store.write("../x.json", "{}")).rejects.toThrow();
    await expect(store.read("a/b.json")).rejects.toThrow();
  });

  it("reports an unchanged write", async () => {
    const store = createSnapshotStore(root);
    expect(await store.write("a.txt", "x")).toBe(true);
    expect(await store.write("a.txt", "x")).toBe(false);
  });
});
