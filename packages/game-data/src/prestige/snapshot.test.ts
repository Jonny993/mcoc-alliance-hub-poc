import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { createSnapshotStore } from "../snapshot/store";

import { PRESTIGE_SNAPSHOT, readPrestigeSnapshot, writePrestigeSnapshot } from "./snapshot";

describe("prestige snapshot", () => {
  let root: string;
  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), "prestige-snapshot-"));
  });
  afterEach(async () => {
    await rm(root, { recursive: true, force: true });
  });

  it("reads back what was written", async () => {
    const store = createSnapshotStore(root);
    const snapshot = {
      list: [{ id: "a" }],
      shared: { x: 1 },
      champions: { a: { etag: "e", raw: 1 } },
    };
    expect(await writePrestigeSnapshot(store, snapshot)).toBe(true);
    expect(await readPrestigeSnapshot(store)).toEqual(snapshot);
    expect(await writePrestigeSnapshot(store, snapshot)).toBe(false);
  });

  it("treats a missing or broken copy as no copy", async () => {
    const store = createSnapshotStore(root);
    expect(await readPrestigeSnapshot(store)).toBeNull();
    await store.write(PRESTIGE_SNAPSHOT, "not json");
    expect(await readPrestigeSnapshot(store)).toBeNull();
    await store.write(PRESTIGE_SNAPSHOT, JSON.stringify({ list: "nope" }));
    expect(await readPrestigeSnapshot(store)).toBeNull();
  });
});
